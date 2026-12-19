import { countWords } from "./markdown";

export type ArticleCheck = { id: string; label: string; ok: boolean; detail: string };

/** Plain on-page checks we can compute exactly from the draft. No guessing, no scores from nowhere. */
export function articleChecks(a: { title: string; metaTitle?: string | null; metaDescription?: string | null; primaryKeyword?: string | null; contentMarkdown?: string | null; slug: string }): ArticleCheck[] {
  const kw = a.primaryKeyword?.trim().toLowerCase() ?? "";
  const md = a.contentMarkdown ?? "";
  const words = countWords(md);
  const intro = md.replace(/^#\s.*$/m, "").split(/\s+/).filter(Boolean).slice(0, 100).join(" ").toLowerCase();
  const h2s = (md.match(/^##\s+.+$/gm) ?? []).map((h) => h.toLowerCase());
  const h1s = md.match(/^#\s+.+$/gm) ?? [];
  const metaTitleLen = a.metaTitle?.length ?? 0;
  const metaDescLen = a.metaDescription?.length ?? 0;
  const has = (s: string | null | undefined) => Boolean(kw && s?.toLowerCase().includes(kw));

  const checks: ArticleCheck[] = [
    { id: "words", label: "Length", ok: words >= 600, detail: `${words.toLocaleString()} words${words < 600 ? " (aim for at least 600 for most topics)" : ""}` },
    { id: "h1", label: "One H1 heading", ok: h1s.length === 1, detail: h1s.length === 1 ? "Exactly one # heading" : `${h1s.length} # headings found` },
    { id: "h2", label: "Section headings", ok: h2s.length >= 3, detail: `${h2s.length} ## headings` },
    { id: "meta_title", label: "Meta title length", ok: metaTitleLen >= 30 && metaTitleLen <= 60, detail: `${metaTitleLen} characters (30-60 is ideal)` },
    { id: "meta_description", label: "Meta description length", ok: metaDescLen >= 120 && metaDescLen <= 160, detail: `${metaDescLen} characters (120-160 is ideal)` },
    { id: "slug", label: "Clean URL slug", ok: /^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug) && a.slug.length <= 75, detail: a.slug || "missing" },
  ];
  if (kw) {
    checks.push(
      { id: "kw_title", label: "Keyword in title", ok: has(a.title), detail: has(a.title) ? "Yes" : `"${a.primaryKeyword}" isn't in the title` },
      { id: "kw_meta", label: "Keyword in meta description", ok: has(a.metaDescription), detail: has(a.metaDescription) ? "Yes" : "Not found" },
      { id: "kw_intro", label: "Keyword in the first 100 words", ok: intro.includes(kw), detail: intro.includes(kw) ? "Yes" : "Not found" },
      { id: "kw_h2", label: "Keyword in a section heading", ok: h2s.some((h) => h.includes(kw)), detail: h2s.some((h) => h.includes(kw)) ? "Yes" : "Not found" },
    );
  }
  return checks;
}
