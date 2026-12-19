import type { CrawlResult, CrawledPage } from "./crawl";
import { AI_CRAWLERS, isAllowed } from "./robots";

export type Severity = "high" | "medium" | "low";
export type Category = "technical" | "content" | "ai";

type CheckDef = { title: string; severity: Severity; category: Category; fix: string; siteWide?: boolean };

/** Every check the audit runs. Ids match `audit_issues.check` when results are saved later. */
export const CHECKS = {
  homepage_error: { title: "Homepage returns an error", severity: "high", category: "technical", siteWide: true, fix: "Make sure the homepage loads with status 200." },
  not_https: { title: "Site is not served over HTTPS", severity: "high", category: "technical", siteWide: true, fix: "Install an SSL certificate and serve every page over https://." },
  http_not_redirected: { title: "HTTP version doesn't redirect to HTTPS", severity: "medium", category: "technical", siteWide: true, fix: "Add a permanent (301) redirect from http:// to https:// for every page." },
  robots_missing: { title: "No robots.txt file", severity: "low", category: "technical", siteWide: true, fix: "Add /robots.txt that allows crawling and lists your sitemap." },
  sitemap_missing: { title: "No XML sitemap found", severity: "medium", category: "technical", siteWide: true, fix: "Publish /sitemap.xml listing your pages and reference it in robots.txt." },
  googlebot_blocked: { title: "robots.txt blocks Google", severity: "high", category: "technical", siteWide: true, fix: "Remove the Disallow rule that blocks Googlebot from your homepage." },
  homepage_noindex: { title: "Homepage is set to noindex", severity: "high", category: "technical", siteWide: true, fix: "Remove the noindex robots tag or header from the homepage." },
  page_errors: { title: "Pages returning errors", severity: "high", category: "technical", fix: "Fix or redirect these pages so they return status 200." },
  broken_links: { title: "Broken internal links", severity: "high", category: "technical", fix: "Update or remove links that point to missing pages." },
  redirect_chains: { title: "Redirect chains", severity: "low", category: "technical", fix: "Link straight to the final URL so visitors and crawlers skip extra redirects." },
  noindex_pages: { title: "Pages hidden from search (noindex)", severity: "medium", category: "technical", fix: "Check these pages are meant to be hidden. If not, remove the noindex tag." },
  canonical_missing: { title: "Missing canonical tag", severity: "low", category: "technical", fix: 'Add <link rel="canonical"> pointing to the preferred URL of each page.' },
  slow_pages: { title: "Slow server response", severity: "medium", category: "technical", fix: "Pages took over 2 seconds to start loading. Check hosting, caching and server work." },
  large_pages: { title: "Very large HTML pages", severity: "low", category: "technical", fix: "Keep page HTML under 1 MB by removing inline data and unused markup." },
  viewport_missing: { title: "Not set up for mobile", severity: "high", category: "technical", fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.' },
  title_missing: { title: "Missing page title", severity: "high", category: "content", fix: "Give every page a unique <title> that describes it." },
  title_length: { title: "Title too short or too long", severity: "low", category: "content", fix: "Aim for titles of 20 to 60 characters so they show in full on Google." },
  title_duplicate: { title: "Duplicate page titles", severity: "medium", category: "content", fix: "Give each page its own title so search engines can tell them apart." },
  description_missing: { title: "Missing meta description", severity: "medium", category: "content", fix: "Write a meta description of 70 to 160 characters for each page." },
  description_length: { title: "Meta description too short or too long", severity: "low", category: "content", fix: "Keep meta descriptions between 70 and 160 characters." },
  description_duplicate: { title: "Duplicate meta descriptions", severity: "low", category: "content", fix: "Write a unique description for each page." },
  h1_missing: { title: "Missing H1 heading", severity: "medium", category: "content", fix: "Add one H1 heading that states what the page is about." },
  h1_multiple: { title: "More than one H1 heading", severity: "low", category: "content", fix: "Use a single H1 per page and H2s for sections." },
  images_missing_alt: { title: "Images without alt text", severity: "medium", category: "content", fix: "Add alt text describing each image, or alt=\"\" for purely decorative ones." },
  thin_content: { title: "Thin content", severity: "low", category: "content", fix: "Pages with under 250 words rarely rank. Expand them or merge them into stronger pages." },
  lang_missing: { title: "Page language not set", severity: "low", category: "content", fix: 'Add a lang attribute to the <html> tag, for example lang="en".' },
  open_graph_missing: { title: "Missing social sharing tags", severity: "low", category: "content", fix: "Add og:title and og:image tags so links look good when shared." },
  llms_txt_missing: { title: "No llms.txt file", severity: "low", category: "ai", siteWide: true, fix: "Add /llms.txt summarising your site and key pages for AI assistants." },
  ai_crawlers_blocked: { title: "AI crawlers blocked in robots.txt", severity: "medium", category: "ai", siteWide: true, fix: "If you want to appear in AI answers, allow these crawlers in robots.txt." },
  structured_data_missing: { title: "No structured data", severity: "medium", category: "ai", fix: "Add JSON-LD structured data (for example Organization, Article or Product) so search and AI engines understand the page." },
  structured_data_invalid: { title: "Broken structured data", severity: "medium", category: "ai", fix: "Fix the JSON-LD blocks that aren't valid JSON." },
  organization_schema_missing: { title: "Homepage doesn't describe your business", severity: "low", category: "ai", siteWide: true, fix: "Add Organization or LocalBusiness JSON-LD to the homepage with your name, logo and links." },
} as const satisfies Record<string, CheckDef>;

export type CheckId = keyof typeof CHECKS;

export type Finding = {
  check: CheckId;
  title: string;
  severity: Severity;
  category: Category;
  fix: string;
  siteWide: boolean;
  affected: { url: string; detail?: string }[];
};

export type AiCrawlerAccess = { token: string; owner: string; allowed: boolean };

const SLOW_MS = 2000;
const LARGE_BYTES = 1_000_000;
const THIN_WORDS = 250;

/** Turns a crawl into findings. Pure: no network, easy to test. */
export function runChecks(crawl: CrawlResult): { findings: Finding[]; passed: CheckId[]; aiCrawlers: AiCrawlerAccess[] } {
  const hits = new Map<CheckId, { url: string; detail?: string }[]>();
  const flag = (check: CheckId, url: string, detail?: string) => {
    const list = hits.get(check) ?? [];
    list.push({ url, detail });
    hits.set(check, list);
  };

  const home = crawl.homepage;
  const homeUrl = home.finalUrl;
  const robots = crawl.robots.parsed;

  // Site-wide checks.
  if (home.status >= 400) flag("homepage_error", homeUrl, `Status ${home.status}`);
  if (!homeUrl.startsWith("https://")) flag("not_https", homeUrl);
  if (crawl.httpRedirectsToHttps === false) flag("http_not_redirected", homeUrl.replace(/^https:/, "http:"));
  if (!crawl.robots.found) flag("robots_missing", new URL("/robots.txt", homeUrl).toString());
  if (!crawl.sitemap.found) flag("sitemap_missing", new URL("/sitemap.xml", homeUrl).toString());
  if (robots && !isAllowed(robots, "Googlebot", "/")) flag("googlebot_blocked", new URL("/robots.txt", homeUrl).toString());
  if (isNoindex(home)) flag("homepage_noindex", homeUrl);
  if (!crawl.llmsTxt.found) flag("llms_txt_missing", new URL("/llms.txt", homeUrl).toString());

  const aiCrawlers: AiCrawlerAccess[] = AI_CRAWLERS.map(({ token, owner }) => ({
    token,
    owner,
    allowed: robots ? isAllowed(robots, token, "/") : true,
  }));
  const blockedAi = aiCrawlers.filter((c) => !c.allowed);
  if (blockedAi.length) flag("ai_crawlers_blocked", new URL("/robots.txt", homeUrl).toString(), blockedAi.map((c) => c.token).join(", "));

  const homeTypes = home.facts?.jsonLd.types ?? [];
  if (home.facts && !homeTypes.some((t) => /^(Organization|Corporation|LocalBusiness|OnlineStore)$|Business$|Store$/.test(t)))
    flag("organization_schema_missing", homeUrl);

  // Page checks.
  for (const page of crawl.pages) {
    const url = page.url;
    if (page !== home && (page.status >= 400 || page.status === 0)) flag("page_errors", url, page.error ?? `Status ${page.status}`);
    if (page.redirects.length > 1) flag("redirect_chains", url, `${page.redirects.length} redirects`);
    if (page.status > 0 && page.timeMs > SLOW_MS) flag("slow_pages", url, `${(page.timeMs / 1000).toFixed(1)} s`);
    if (page.bytes > LARGE_BYTES) flag("large_pages", url, `${(page.bytes / 1_000_000).toFixed(1)} MB`);

    const f = page.facts;
    if (!f) continue;
    if (page !== home && isNoindex(page)) flag("noindex_pages", url);
    if (!f.canonical) flag("canonical_missing", url);
    if (!f.hasViewport) flag("viewport_missing", url);

    if (!f.title) flag("title_missing", url);
    else if (f.title.length < 20 || f.title.length > 60) flag("title_length", url, `${f.title.length} characters`);
    if (!f.metaDescription) flag("description_missing", url);
    else if (f.metaDescription.length < 70 || f.metaDescription.length > 160)
      flag("description_length", url, `${f.metaDescription.length} characters`);
    if (f.h1s.length === 0) flag("h1_missing", url);
    else if (f.h1s.length > 1) flag("h1_multiple", url, `${f.h1s.length} H1s`);
    if (f.images.missingAlt > 0) flag("images_missing_alt", url, `${f.images.missingAlt} of ${f.images.total} images`);
    if (f.wordCount < THIN_WORDS) flag("thin_content", url, `${f.wordCount} words`);
    if (!f.lang) flag("lang_missing", url);
    if (!f.openGraph.title || !f.openGraph.image) flag("open_graph_missing", url);
    if (f.jsonLd.types.length === 0 && f.jsonLd.invalidBlocks === 0) flag("structured_data_missing", url);
    if (f.jsonLd.invalidBlocks > 0) flag("structured_data_invalid", url, `${f.jsonLd.invalidBlocks} invalid block(s)`);
  }

  for (const link of crawl.brokenLinks) {
    const where = link.foundOn.slice(0, 3).join(", ");
    flag("broken_links", link.url, `${link.status ? `Status ${link.status}` : (link.error ?? "No response")}, linked from ${where}`);
  }

  duplicates(crawl.pages, (f) => f.title, "title_duplicate", flag);
  duplicates(crawl.pages, (f) => f.metaDescription, "description_duplicate", flag);

  const findings: Finding[] = [];
  const passed: CheckId[] = [];
  for (const id of Object.keys(CHECKS) as CheckId[]) {
    const def: CheckDef = CHECKS[id];
    const affected = hits.get(id);
    if (affected?.length) {
      findings.push({ check: id, title: def.title, severity: def.severity, category: def.category, fix: def.fix, siteWide: !!def.siteWide, affected });
    } else {
      passed.push(id);
    }
  }
  const order: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || b.affected.length - a.affected.length);
  return { findings, passed, aiCrawlers };
}

function isNoindex(page: CrawledPage) {
  return /\bnoindex\b/.test(page.facts?.metaRobots ?? "") || /\bnoindex\b/.test(page.xRobotsTag);
}

function duplicates(
  pages: CrawledPage[],
  pick: (f: NonNullable<CrawledPage["facts"]>) => string | null,
  check: CheckId,
  flag: (check: CheckId, url: string, detail?: string) => void,
) {
  const groups = new Map<string, string[]>();
  for (const p of pages) {
    const value = p.facts ? pick(p.facts)?.trim().toLowerCase() : null;
    if (!value) continue;
    groups.set(value, [...(groups.get(value) ?? []), p.url]);
  }
  for (const [value, urls] of groups) {
    if (urls.length < 2) continue;
    for (const url of urls) flag(check, url, `Shared by ${urls.length} pages: "${value.slice(0, 70)}"`);
  }
}

const PENALTY: Record<Severity, number> = { high: 20, medium: 10, low: 4 };

/** 0 to 100 per category, and an overall score weighted 40% technical, 35% content, 25% AI. */
export function scoreFindings(findings: Finding[], htmlPages: number) {
  const scores: Record<Category, number> = { technical: 100, content: 100, ai: 100 };
  for (const f of findings) {
    const share = f.siteWide ? 1 : 0.4 + 0.6 * Math.min(1, f.affected.length / Math.max(1, htmlPages));
    scores[f.category] -= PENALTY[f.severity] * share;
  }
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const technical = clamp(scores.technical);
  const content = clamp(scores.content);
  const ai = clamp(scores.ai);
  return { overall: clamp(technical * 0.4 + content * 0.35 + ai * 0.25), technical, content, ai };
}
