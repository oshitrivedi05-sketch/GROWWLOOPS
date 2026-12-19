import { describe, expect, it } from "vitest";
import { extractPageFacts } from "./extract";
import { isAllowed, parseRobots } from "./robots";
import { parseSitemap } from "./sitemap";

describe("robots.txt", () => {
  const robots = parseRobots(`
# comment
User-agent: *
Disallow: /admin/
Allow: /admin/public
Disallow: /*.pdf$

User-agent: GPTBot
User-agent: ClaudeBot
Disallow: /

Sitemap: https://acme.com/sitemap.xml
`);

  it("reads sitemaps", () => {
    expect(robots.sitemaps).toEqual(["https://acme.com/sitemap.xml"]);
  });

  it("applies the longest matching rule", () => {
    expect(isAllowed(robots, "GrowLoopBot", "/")).toBe(true);
    expect(isAllowed(robots, "GrowLoopBot", "/admin/settings")).toBe(false);
    expect(isAllowed(robots, "GrowLoopBot", "/admin/public/page")).toBe(true);
  });

  it("supports * and $ patterns", () => {
    expect(isAllowed(robots, "Googlebot", "/files/report.pdf")).toBe(false);
    expect(isAllowed(robots, "Googlebot", "/files/report.pdf?x=1")).toBe(true);
  });

  it("uses a crawler's own group instead of *", () => {
    expect(isAllowed(robots, "GPTBot", "/")).toBe(false);
    expect(isAllowed(robots, "claudebot", "/blog")).toBe(false);
    expect(isAllowed(robots, "PerplexityBot", "/blog")).toBe(true);
  });

  it("treats an empty Disallow as allow all", () => {
    expect(isAllowed(parseRobots("User-agent: *\nDisallow:"), "x", "/anything")).toBe(true);
  });
});

describe("sitemap", () => {
  it("reads a urlset", () => {
    const xml = `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url><loc>https://acme.com/</loc></url><url><loc> https://acme.com/about </loc></url></urlset>`;
    expect(parseSitemap(xml)).toEqual({ kind: "urlset", urls: ["https://acme.com/", "https://acme.com/about"] });
  });
  it("reads a sitemap index", () => {
    const xml = `<sitemapindex><sitemap><loc>https://acme.com/s1.xml</loc></sitemap></sitemapindex>`;
    expect(parseSitemap(xml)).toEqual({ kind: "index", urls: ["https://acme.com/s1.xml"] });
  });
  it("rejects HTML", () => {
    expect(parseSitemap("<html><body>Not found</body></html>").kind).toBe("invalid");
  });
});

describe("extractPageFacts", () => {
  const html = `<!doctype html><html lang="en"><head>
    <title> Acme Plumbing | Fast repairs </title>
    <meta name="description" content="Same-day plumbing repairs in Austin.">
    <meta name="robots" content="NOINDEX, follow">
    <meta name="viewport" content="width=device-width">
    <meta property="og:title" content="Acme">
    <link rel="canonical" href="/home">
    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization"},{"@type":["WebSite","Thing"]}]}</script>
    <script type="application/ld+json">{ broken json </script>
  </head><body>
    <h1>Plumbing   repairs</h1><h1>Second</h1>
    <img src="/a.png"><img src="/b.png" alt=""><img src="/c.png" alt="Van">
    <a href="/services#top">Services</a><a href="https://other.com/x">Other</a>
    <a href="mailto:hi@acme.com">Mail</a><a href="#main">Skip</a>
    <script>var hidden = "not counted words here";</script>
    <p>one two three</p>
  </body></html>`;
  const f = extractPageFacts(html, "https://acme.com/");

  it("reads head tags", () => {
    expect(f.title).toBe("Acme Plumbing | Fast repairs");
    expect(f.metaDescription).toBe("Same-day plumbing repairs in Austin.");
    expect(f.metaRobots).toBe("noindex, follow");
    expect(f.canonical).toBe("https://acme.com/home");
    expect(f.lang).toBe("en");
    expect(f.hasViewport).toBe(true);
    expect(f.openGraph).toEqual({ title: true, description: false, image: false });
  });

  it("reads structured data, including @graph and broken blocks", () => {
    expect(f.jsonLd).toEqual({ types: ["Organization", "WebSite", "Thing"], invalidBlocks: 1 });
  });

  it("reads headings, images and links", () => {
    expect(f.h1s).toEqual(["Plumbing repairs", "Second"]);
    expect(f.images).toEqual({ total: 3, missingAlt: 1, examples: ["https://acme.com/a.png"] });
    expect(f.links).toEqual(["https://acme.com/services", "https://other.com/x"]);
  });

  it("counts visible words only", () => {
    expect(f.wordCount).toBe(10);
  });
});
