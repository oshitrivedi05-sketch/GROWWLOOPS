import { absolute, extractPageFacts, type PageFacts } from "./extract";
import { isAllowed, parseRobots, type Robots } from "./robots";
import { AUDIT_BOT_TOKEN, type FetchResult, type Fetcher } from "./safe-fetch";
import { parseSitemap } from "./sitemap";

export type CrawledPage = {
  url: string;
  finalUrl: string;
  status: number;
  redirects: { url: string; status: number }[];
  timeMs: number;
  bytes: number;
  isHtml: boolean;
  xRobotsTag: string;
  error?: string;
  facts?: PageFacts;
};

export type BrokenLink = { url: string; status: number; error?: string; foundOn: string[] };

export type CrawlResult = {
  startUrl: string;
  homepage: CrawledPage;
  pages: CrawledPage[];
  robots: { found: boolean; parsed: Robots | null };
  sitemap: { found: boolean; urls: string[]; source: string | null };
  llmsTxt: { found: boolean };
  /** null when the homepage isn't served over https, so the check doesn't apply. */
  httpRedirectsToHttps: boolean | null;
  brokenLinks: BrokenLink[];
  skippedByRobots: string[];
  discoveredPages: number;
  maxPages: number;
  durationMs: number;
};

export class AuditError extends Error {}

export type CrawlOptions = { maxPages?: number; concurrency?: number; maxLinkChecks?: number };

const NON_PAGE = /\.(pdf|jpe?g|png|gif|webp|avif|svg|ico|css|js|mjs|json|xml|txt|zip|gz|rar|mp4|mp3|webm|mov|woff2?|ttf|eot|docx?|xlsx?|pptx?|csv)$/i;

/** Crawl a site the way the audit needs: homepage, site files, then up to `maxPages` pages. */
export async function crawlSite(startUrl: string, fetcher: Fetcher, opts: CrawlOptions = {}): Promise<CrawlResult> {
  const { maxPages = 25, concurrency = 4, maxLinkChecks = 40 } = opts;
  const started = Date.now();

  // The homepage is fetched because the person asked for it; later pages obey robots.txt.
  const homeRes = await fetcher(startUrl);
  if (homeRes.status === 0) throw new AuditError(homeRes.error ?? "We couldn't reach that site.");
  const homepage = toPage(homeRes);
  if (!homepage.isHtml && homeRes.status < 400) throw new AuditError("That address doesn't return a web page.");

  const base = new URL(homeRes.finalUrl);
  const origin = base.origin;
  const sameSite = (u: string) => {
    try {
      return bareHost(new URL(u).hostname) === bareHost(base.hostname);
    } catch {
      return false;
    }
  };

  // Site files.
  const robotsRes = await fetcher(`${origin}/robots.txt`, { maxBytes: 500_000 });
  const robotsFound = robotsRes.status === 200 && !isHtml(robotsRes.contentType);
  const robots = robotsFound ? parseRobots(robotsRes.body) : null;
  const allowed = (u: string) => {
    if (!robots) return true;
    const { pathname, search } = new URL(u);
    return isAllowed(robots, AUDIT_BOT_TOKEN, pathname + search);
  };

  const sitemap = await readSitemaps(origin, robots, fetcher);

  const llmsRes = await fetcher(`${origin}/llms.txt`, { maxBytes: 200_000 });
  const llmsFound = llmsRes.status === 200 && !isHtml(llmsRes.contentType) && llmsRes.body.trim().length > 0;

  let httpRedirectsToHttps: boolean | null = null;
  if (base.protocol === "https:") {
    const httpRes = await fetcher(`http://${base.host}/`, { method: "HEAD" });
    httpRedirectsToHttps = httpRes.status > 0 && httpRes.finalUrl.startsWith("https://");
  }

  // Pages: homepage links first (usually the main navigation), then the sitemap.
  const seen = new Set<string>([key(startUrl), key(homeRes.finalUrl)]);
  const queue: string[] = [];
  const skippedByRobots: string[] = [];
  const enqueue = (u: string) => {
    const k = key(u);
    if (seen.has(k) || !sameSite(u) || NON_PAGE.test(new URL(u).pathname)) return;
    seen.add(k);
    if (!allowed(u)) {
      skippedByRobots.push(u);
      return;
    }
    queue.push(u);
  };
  homepage.facts?.links.forEach(enqueue);
  sitemap.urls.forEach((u) => {
    const abs = absolute(u, origin);
    if (abs) enqueue(abs);
  });

  const pages: CrawledPage[] = [homepage];
  const finalUrls = new Set([key(homepage.finalUrl)]);
  await pool(concurrency, async () => {
    while (pages.length < maxPages && queue.length) {
      const next = queue.shift()!;
      const page = toPage(await fetcher(next));
      if (pages.length >= maxPages) return;
      // A redirect to a page we already have: keep it for the redirect checks, but
      // don't check its content twice.
      if (finalUrls.has(key(page.finalUrl))) page.facts = undefined;
      finalUrls.add(key(page.finalUrl));
      pages.push(page);
      page.facts?.links.forEach(enqueue);
    }
  });

  const brokenLinks = await findBrokenLinks(pages, (u) => sameSite(u) && allowed(u), fetcher, maxLinkChecks);

  return {
    startUrl,
    homepage,
    pages,
    robots: { found: robotsFound, parsed: robots },
    sitemap,
    llmsTxt: { found: llmsFound },
    httpRedirectsToHttps,
    brokenLinks,
    skippedByRobots,
    discoveredPages: pages.length + queue.length,
    maxPages,
    durationMs: Date.now() - started,
  };
}

async function readSitemaps(origin: string, robots: Robots | null, fetcher: Fetcher) {
  const candidates = robots?.sitemaps.length ? robots.sitemaps.slice(0, 3) : [`${origin}/sitemap.xml`];
  const urls: string[] = [];
  let source: string | null = null;
  for (const candidate of candidates) {
    const res = await fetcher(candidate, { maxBytes: 5_000_000 });
    if (res.status !== 200) continue;
    const parsed = parseSitemap(res.body);
    if (parsed.kind === "invalid") continue;
    source ??= candidate;
    if (parsed.kind === "urlset") urls.push(...parsed.urls);
    else {
      // A sitemap index: read the first few child sitemaps.
      for (const child of parsed.urls.slice(0, 3)) {
        const childRes = await fetcher(child, { maxBytes: 5_000_000 });
        const childParsed = childRes.status === 200 ? parseSitemap(childRes.body) : null;
        if (childParsed?.kind === "urlset") urls.push(...childParsed.urls);
      }
    }
  }
  return { found: source !== null, urls, source };
}

async function findBrokenLinks(
  pages: CrawledPage[],
  /** Links we may check: same site and allowed by robots.txt. */
  checkable: (u: string) => boolean,
  fetcher: Fetcher,
  maxChecks: number,
): Promise<BrokenLink[]> {
  const crawled = new Map<string, CrawledPage>();
  for (const p of pages) {
    crawled.set(key(p.url), p);
    crawled.set(key(p.finalUrl), p);
  }
  const foundOn = new Map<string, string[]>();
  for (const p of pages) {
    for (const link of p.facts?.links ?? []) {
      if (!checkable(link)) continue;
      const list = foundOn.get(key(link)) ?? [];
      if (!list.includes(p.url)) list.push(p.url);
      foundOn.set(key(link), list);
    }
  }

  const broken: BrokenLink[] = [];
  const toCheck: string[] = [];
  for (const [link, sources] of foundOn) {
    const page = crawled.get(link);
    if (page) {
      if (page.status >= 400 || page.status === 0) broken.push({ url: page.url, status: page.status, error: page.error, foundOn: sources });
    } else {
      toCheck.push(link);
    }
  }

  const checks = toCheck.slice(0, maxChecks);
  await pool(4, async () => {
    while (checks.length) {
      const link = checks.shift()!;
      let res: FetchResult = await fetcher(link, { method: "HEAD" });
      // Some servers don't support HEAD; ask again with a tiny GET.
      if (res.status === 405 || res.status === 501) res = await fetcher(link, { maxBytes: 1024 });
      if (res.status >= 400 || res.status === 0) {
        broken.push({ url: link, status: res.status, error: res.error, foundOn: foundOn.get(link) ?? [] });
      }
    }
  });
  return broken;
}

function toPage(res: FetchResult): CrawledPage {
  const html = isHtml(res.contentType);
  return {
    url: res.url,
    finalUrl: res.finalUrl,
    status: res.status,
    redirects: res.redirects,
    timeMs: res.timeMs,
    bytes: res.bytes,
    isHtml: html,
    xRobotsTag: res.xRobotsTag.toLowerCase(),
    error: res.error,
    facts: html && res.status < 400 && res.body ? extractPageFacts(res.body, res.finalUrl) : undefined,
  };
}

function isHtml(contentType: string) {
  return /text\/html|application\/xhtml\+xml/i.test(contentType);
}

function bareHost(host: string) {
  return host.toLowerCase().replace(/^www\./, "");
}

/** Dedupe key: no fragment, no trailing slash (except root), lowercase host. */
export function key(u: string) {
  try {
    const url = new URL(u);
    url.hash = "";
    const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
    return `${url.protocol}//${url.host.toLowerCase()}${path}${url.search}`;
  } catch {
    return u;
  }
}

async function pool(size: number, worker: () => Promise<void>) {
  await Promise.all(Array.from({ length: size }, worker));
}
