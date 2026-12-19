import * as cheerio from "cheerio";
import { safeFetch, type Fetcher } from "@/server/audit/safe-fetch";

export type LinkCheck = {
  /** unverified: the site refused our checker (bot protection), so the link's state is unknown. */
  status: "active" | "lost" | "broken" | "unverified";
  httpStatus: number | null;
  anchor: string | null;
  nofollow: boolean;
  detail: string;
};

function comparable(u: URL) {
  return `${u.hostname.replace(/^www\./, "").toLowerCase()}${u.pathname.replace(/\/+$/, "") || ""}`;
}

/** Does `href` (relative to `base`) point at `target`? Root targets match any page on that domain. */
export function linksTo(href: string, base: string, target: string) {
  let link: URL, goal: URL;
  try {
    link = new URL(href, base);
    goal = new URL(target);
  } catch {
    return false;
  }
  if (!/^https?:$/.test(link.protocol)) return false;
  const host = (u: URL) => u.hostname.replace(/^www\./, "").toLowerCase();
  if (goal.pathname === "/" || goal.pathname === "") return host(link) === host(goal);
  return comparable(link) === comparable(goal);
}

/** Visits the linking page and looks for the link, its anchor text and rel attributes. */
export async function checkBacklink(sourceUrl: string, targetUrl: string, fetcher: Fetcher = safeFetch): Promise<LinkCheck> {
  const res = await fetcher(sourceUrl, { timeoutMs: 15_000 });
  if (res.error) return { status: "broken", httpStatus: null, anchor: null, nofollow: false, detail: res.error };
  if ([401, 403, 429, 503].includes(res.status))
    return { status: "unverified", httpStatus: res.status, anchor: null, nofollow: false, detail: `The linking site blocked GrowLoop's checker (HTTP ${res.status}), so this link couldn't be verified. Check it in a browser.` };
  if (res.status >= 400) return { status: "broken", httpStatus: res.status, anchor: null, nofollow: false, detail: `The linking page returned HTTP ${res.status}` };
  if (!/html/i.test(res.contentType)) return { status: "lost", httpStatus: res.status, anchor: null, nofollow: false, detail: "The linking page isn't HTML anymore" };

  const $ = cheerio.load(res.body);
  const pageNoindex = /noindex/i.test($('meta[name="robots"]').attr("content") ?? "") || /noindex/i.test(res.xRobotsTag);
  let found: { anchor: string; rel: string } | null = null;
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    if (linksTo(href, res.finalUrl, targetUrl)) {
      found = { anchor: $(el).text().replace(/\s+/g, " ").trim() || ($(el).find("img").attr("alt") ?? "(image)"), rel: ($(el).attr("rel") ?? "").toLowerCase() };
      return false;
    }
  });
  if (!found) return { status: "lost", httpStatus: res.status, anchor: null, nofollow: false, detail: "The page loads but no longer links to your URL" };
  const { anchor, rel } = found as { anchor: string; rel: string };
  const nofollow = /\b(nofollow|ugc|sponsored)\b/.test(rel);
  return {
    status: "active",
    httpStatus: res.status,
    anchor: anchor.slice(0, 200),
    nofollow,
    detail: [nofollow ? `rel="${rel}"` : "Followed link", pageNoindex ? "page is noindex" : null].filter(Boolean).join(" · "),
  };
}
