import { normalizeUrl } from "@/lib/url";
import type { AuditReport } from "@/lib/audit-report";
import { CHECKS, runChecks, scoreFindings } from "./checks";
import { AuditError, crawlSite, type CrawlOptions } from "./crawl";
import { assertSafeUrl, safeFetch, UnsafeUrlError, type Fetcher } from "./safe-fetch";

export { AuditError } from "./crawl";

/** Runs a full audit of a site and returns a report ready to show (or, later, to save). */
export async function runAudit(input: string, fetcher: Fetcher = safeFetch, options?: CrawlOptions): Promise<AuditReport> {
  const url = normalizeUrl(input);
  if (!url) throw new AuditError("Enter a valid website, like yourbusiness.com");
  if (fetcher === safeFetch) {
    try {
      await assertSafeUrl(url);
    } catch (err) {
      throw new AuditError(err instanceof UnsafeUrlError ? err.message : "That site can't be audited.");
    }
  }

  const crawl = await crawlSite(url, fetcher, options);
  const { findings, passed, aiCrawlers } = runChecks(crawl);
  const htmlPages = crawl.pages.filter((p) => p.facts).length;
  const issuesByUrl = new Map<string, number>();
  for (const f of findings) for (const a of f.affected) issuesByUrl.set(a.url, (issuesByUrl.get(a.url) ?? 0) + 1);

  return {
    url,
    finalUrl: crawl.homepage.finalUrl,
    auditedAt: new Date().toISOString(),
    scores: scoreFindings(findings, htmlPages),
    findings,
    passed: passed.map((id) => ({ check: id, title: CHECKS[id].title, category: CHECKS[id].category })),
    pages: crawl.pages.map((p) => ({
      url: p.url,
      finalUrl: p.finalUrl,
      status: p.status,
      title: p.facts?.title ?? null,
      timeMs: p.timeMs,
      words: p.facts?.wordCount ?? null,
      issues: issuesByUrl.get(p.url) ?? 0,
      error: p.error ?? null,
    })),
    siteFiles: {
      robotsTxt: crawl.robots.found,
      sitemap: crawl.sitemap.found,
      sitemapUrls: crawl.sitemap.urls.length,
      llmsTxt: crawl.llmsTxt.found,
    },
    aiCrawlers,
    stats: {
      pagesAudited: crawl.pages.length,
      pagesDiscovered: crawl.discoveredPages,
      maxPages: crawl.maxPages,
      skippedByRobots: crawl.skippedByRobots.length,
      durationMs: crawl.durationMs,
    },
  };
}
