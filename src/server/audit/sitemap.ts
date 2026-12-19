import * as cheerio from "cheerio";

export type ParsedSitemap = { kind: "urlset" | "index" | "invalid"; urls: string[] };

/** Reads a sitemap.xml or a sitemap index. Returns page URLs or child sitemap URLs. */
export function parseSitemap(xml: string): ParsedSitemap {
  const $ = cheerio.load(xml, { xml: true });
  if ($("sitemapindex").length) {
    return { kind: "index", urls: $("sitemapindex > sitemap > loc").map((_, el) => $(el).text().trim()).get().filter(Boolean) };
  }
  if ($("urlset").length) {
    return { kind: "urlset", urls: $("urlset > url > loc").map((_, el) => $(el).text().trim()).get().filter(Boolean) };
  }
  return { kind: "invalid", urls: [] };
}
