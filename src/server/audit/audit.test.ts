import { describe, expect, it } from "vitest";
import { CHECKS, scoreFindings, type Finding } from "./checks";
import { AuditError, crawlSite } from "./crawl";
import { runAudit } from "./index";
import type { FetchResult, Fetcher } from "./safe-fetch";

type Route = { status?: number; body?: string; type?: string; location?: string; timeMs?: number };

/** A fake website served from memory, so the crawler and checks run without the network. */
function fakeSite(routes: Record<string, Route>) {
  const requested: string[] = [];
  const fetcher: Fetcher = async (start, opts = {}) => {
    let url = new URL(start).toString();
    const redirects: FetchResult["redirects"] = [];
    for (;;) {
      requested.push(`${opts.method ?? "GET"} ${url}`);
      const route = routes[url] ?? { status: 404, body: "<html><body>Not found</body></html>" };
      const status = route.status ?? 200;
      if (route.location) {
        redirects.push({ url, status });
        url = new URL(route.location, url).toString();
        continue;
      }
      return {
        url: start,
        finalUrl: url,
        status,
        redirects,
        contentType: route.type ?? "text/html; charset=utf-8",
        xRobotsTag: "",
        body: opts.method === "HEAD" ? "" : (route.body ?? ""),
        bytes: route.body?.length ?? 0,
        truncated: false,
        timeMs: route.timeMs ?? 50,
      };
    }
  };
  return { fetcher, requested };
}

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");
const page = ({ title, description, h1 = "Heading", body = words(300), head = "", extra = "" }: {
  title: string;
  description?: string;
  h1?: string | null;
  body?: string;
  head?: string;
  extra?: string;
}) => `<!doctype html><html lang="en"><head><title>${title}</title>
  ${description ? `<meta name="description" content="${description}">` : ""}
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta property="og:title" content="x"><meta property="og:image" content="/og.png">
  <link rel="canonical" href="/">
  ${head}</head><body>${h1 ? `<h1>${h1}</h1>` : ""}<p>${body}</p>${extra}</body></html>`;

const goodDescription = "A clear description of this page that is long enough to be useful in results.";
const orgSchema = `<script type="application/ld+json">{"@type":"Organization","name":"Acme"}</script>`;

const site = {
  "https://acme.com/": {
    body: page({
      title: "Acme Plumbing | Austin repairs",
      description: goodDescription,
      head: orgSchema,
      extra: `<a href="/about">About</a><a href="/blog">Blog</a><a href="/missing">Missing</a>
              <a href="/files/menu.pdf">PDF</a><a href="https://other.com/">Other</a>`,
    }),
  },
  "https://acme.com/robots.txt": {
    type: "text/plain",
    body: "User-agent: *\nDisallow: /private\n\nUser-agent: GPTBot\nDisallow: /\n\nSitemap: https://acme.com/sitemap.xml",
  },
  "https://acme.com/sitemap.xml": {
    type: "application/xml",
    body: `<urlset>${["/", "/about", "/blog", "/private/x", "/old"].map((p) => `<url><loc>https://acme.com${p}</loc></url>`).join("")}</urlset>`,
  },
  "http://acme.com/": { status: 301, location: "https://acme.com/" },
  "https://acme.com/about": {
    body: `<html><head><title>Our story at Acme</title></head><body><img src="/team.jpg"><p>${words(400)}</p></body></html>`,
  },
  "https://acme.com/blog": {
    body: page({ title: "Our story at Acme", description: goodDescription, body: words(80), head: orgSchema }),
  },
  "https://acme.com/old": { status: 301, location: "/about-old" },
  "https://acme.com/about-old": { status: 301, location: "/about" },
  "https://acme.com/files/menu.pdf": { type: "application/pdf", body: "%PDF" },
  "https://acme.com/private/x": { body: page({ title: "Private page title here" }) },
};

describe("crawlSite + runChecks", () => {
  it("crawls the site, obeys robots.txt and reports real issues", async () => {
    const { fetcher, requested } = fakeSite(site);
    const report = await runAudit("acme.com", fetcher);

    // Crawling
    const crawled = report.pages.map((p) => p.url);
    expect(crawled).toEqual(
      expect.arrayContaining(["https://acme.com", "https://acme.com/about", "https://acme.com/blog", "https://acme.com/missing", "https://acme.com/old"]),
    );
    expect(requested.some((r) => r.includes("/private/x"))).toBe(false);
    expect(requested.some((r) => r.includes("other.com") || r.startsWith("GET https://acme.com/files"))).toBe(false);
    // Files are link-checked with a HEAD request but never crawled as pages.
    expect(requested).toContain("HEAD https://acme.com/files/menu.pdf");
    expect(report.stats.skippedByRobots).toBe(1);
    expect(report.siteFiles).toEqual({ robotsTxt: true, sitemap: true, sitemapUrls: 5, llmsTxt: false });
    expect(report.aiCrawlers.find((c) => c.token === "GPTBot")?.allowed).toBe(false);
    expect(report.aiCrawlers.find((c) => c.token === "ClaudeBot")?.allowed).toBe(true);

    // Findings
    const byCheck = Object.fromEntries(report.findings.map((f) => [f.check, f.affected.map((a) => a.url)]));
    expect(byCheck.page_errors).toEqual(["https://acme.com/missing"]);
    expect(byCheck.broken_links).toEqual(["https://acme.com/missing"]);
    expect(byCheck.redirect_chains).toEqual(["https://acme.com/old"]);
    expect(byCheck.title_duplicate).toEqual(expect.arrayContaining(["https://acme.com/about", "https://acme.com/blog"]));
    expect(byCheck.description_missing).toContain("https://acme.com/about");
    expect(byCheck.h1_missing).toContain("https://acme.com/about");
    expect(byCheck.images_missing_alt).toEqual(["https://acme.com/about"]);
    expect(byCheck.viewport_missing).toContain("https://acme.com/about");
    expect(byCheck.thin_content).toContain("https://acme.com/blog");
    expect(byCheck.ai_crawlers_blocked).toHaveLength(1);
    expect(report.findings.find((f) => f.check === "ai_crawlers_blocked")?.affected[0].detail).toBe("GPTBot");
    expect(byCheck.llms_txt_missing).toHaveLength(1);

    const passed = report.passed.map((p) => p.check);
    expect(passed).toEqual(expect.arrayContaining(["not_https", "http_not_redirected", "robots_missing", "sitemap_missing", "googlebot_blocked", "organization_schema_missing"]));
    expect(report.findings.length + report.passed.length).toBe(Object.keys(CHECKS).length);

    // High-severity issues come first
    expect(report.findings[0].severity).toBe("high");
    expect(report.scores.overall).toBeGreaterThan(0);
    expect(report.scores.overall).toBeLessThan(100);
  });

  it("flags a site with no https, no site files and a blocked Google", async () => {
    const { fetcher } = fakeSite({
      "https://bare.com/": { status: 301, location: "http://bare.com/" },
      "http://bare.com/": { body: page({ title: "Bare site homepage title", description: goodDescription }) },
      "http://bare.com/robots.txt": { type: "text/plain", body: "User-agent: Googlebot\nDisallow: /" },
    });
    const report = await runAudit("bare.com", fetcher);
    const checks = report.findings.map((f) => f.check);
    expect(checks).toEqual(expect.arrayContaining(["not_https", "googlebot_blocked", "sitemap_missing", "llms_txt_missing", "organization_schema_missing"]));
    expect(checks).not.toContain("http_not_redirected");
  });

  it("stops at the page limit", async () => {
    const links = Array.from({ length: 40 }, (_, i) => `<a href="/p${i}">p</a>`).join("");
    const routes: Record<string, Route> = { "https://big.com/": { body: page({ title: "Big site homepage title", extra: links }) } };
    for (let i = 0; i < 40; i++) routes[`https://big.com/p${i}`] = { body: page({ title: `Page number ${i} on big` }) };
    const { fetcher } = fakeSite(routes);
    const crawl = await crawlSite("https://big.com", fetcher, { maxPages: 10 });
    expect(crawl.pages).toHaveLength(10);
    expect(crawl.discoveredPages).toBeGreaterThan(10);
  });

  it("explains when the site can't be reached", async () => {
    const fetcher: Fetcher = async (url) => ({ url, finalUrl: url, status: 0, redirects: [], contentType: "", xRobotsTag: "", body: "", bytes: 0, truncated: false, timeMs: 0, error: "The site refused the connection." });
    await expect(crawlSite("https://down.com", fetcher)).rejects.toThrow(new AuditError("The site refused the connection."));
    await expect(runAudit("not a url", fetcher)).rejects.toThrow("Enter a valid website");
  });
});

describe("scoreFindings", () => {
  const finding = (over: Partial<Finding>): Finding => ({
    check: "title_missing",
    title: "",
    severity: "high",
    category: "content",
    fix: "",
    siteWide: false,
    affected: [{ url: "x" }],
    ...over,
  });

  it("is 100 with no issues", () => {
    expect(scoreFindings([], 5)).toEqual({ overall: 100, technical: 100, content: 100, ai: 100 });
  });

  it("weights by severity and how many pages are affected", () => {
    const some = scoreFindings([finding({ affected: [{ url: "a" }] })], 10).content;
    const all = scoreFindings([finding({ affected: Array.from({ length: 10 }, (_, i) => ({ url: `${i}` })) })], 10).content;
    expect(all).toBe(80);
    expect(some).toBeGreaterThan(all);
    expect(scoreFindings([finding({ severity: "low", category: "ai", siteWide: true })], 10).ai).toBe(96);
  });
});
