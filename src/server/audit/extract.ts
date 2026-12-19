import * as cheerio from "cheerio";

/** Everything the checks need from one HTML page. */
export type PageFacts = {
  title: string | null;
  metaDescription: string | null;
  metaRobots: string;
  canonical: string | null;
  h1s: string[];
  lang: string | null;
  hasViewport: boolean;
  openGraph: { title: boolean; description: boolean; image: boolean };
  jsonLd: { types: string[]; invalidBlocks: number };
  images: { total: number; missingAlt: number; examples: string[] };
  /** Absolute URLs of links on this page (fragment removed). */
  links: string[];
  wordCount: number;
};

export function extractPageFacts(html: string, pageUrl: string): PageFacts {
  const $ = cheerio.load(html);
  const meta = (name: string) =>
    $(`meta[name="${name}" i]`).first().attr("content")?.trim() ?? null;
  const property = (name: string) => Boolean($(`meta[property="${name}" i]`).first().attr("content")?.trim());

  const types: string[] = [];
  let invalidBlocks = 0;
  $('script[type="application/ld+json" i]').each((_, el) => {
    try {
      collectTypes(JSON.parse($(el).text()), types);
    } catch {
      invalidBlocks++;
    }
  });

  let missingAlt = 0;
  const examples: string[] = [];
  const imgs = $("img");
  imgs.each((_, el) => {
    const alt = $(el).attr("alt");
    // alt="" is valid for decorative images; only a missing attribute is a problem.
    if (alt === undefined) {
      missingAlt++;
      const src = $(el).attr("src");
      if (src && examples.length < 5) examples.push(absolute(src, pageUrl) ?? src);
    }
  });

  const links = new Set<string>();
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href")!.trim();
    if (!href || /^(mailto|tel|javascript|data):/i.test(href) || href.startsWith("#")) return;
    const abs = absolute(href, pageUrl);
    if (abs) links.add(abs);
  });

  const canonicalHref = $('link[rel~="canonical" i]').first().attr("href");
  $("script, style, noscript, template").remove();
  // Separate adjacent elements so "<h1>A</h1><p>B</p>" counts as two words, not "AB".
  $("body *").append(" ");
  const text = $("body").text().replace(/\s+/g, " ").trim();

  return {
    title: $("title").first().text().trim() || null,
    metaDescription: meta("description") || null,
    metaRobots: (meta("robots") ?? "").toLowerCase(),
    canonical: canonicalHref ? absolute(canonicalHref, pageUrl) : null,
    h1s: $("h1")
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get(),
    lang: $("html").attr("lang")?.trim() || null,
    hasViewport: Boolean(meta("viewport")),
    openGraph: { title: property("og:title"), description: property("og:description"), image: property("og:image") },
    jsonLd: { types, invalidBlocks },
    images: { total: imgs.length, missingAlt, examples },
    links: [...links],
    wordCount: text ? text.split(" ").length : 0,
  };
}

function collectTypes(node: unknown, out: string[]) {
  if (Array.isArray(node)) return node.forEach((n) => collectTypes(n, out));
  if (!node || typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  const t = obj["@type"];
  if (typeof t === "string") out.push(t);
  else if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && out.push(x));
  if (obj["@graph"]) collectTypes(obj["@graph"], out);
}

/** Absolute http(s) URL without the #fragment, or null. */
export function absolute(href: string, base: string): string | null {
  try {
    const url = new URL(href, base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}
