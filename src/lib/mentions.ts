export type Entity = { name: string; domain: string };

function variants(e: Entity) {
  const base = e.domain.replace(/^www\./, "").toLowerCase();
  const stem = base.split(".")[0];
  const names = [e.name.toLowerCase().trim(), base];
  if (stem.length >= 4) names.push(stem);
  return [...new Set(names.filter((n) => n.length >= 3))];
}

function firstIndex(text: string, e: Entity) {
  const lower = text.toLowerCase();
  let best = -1;
  for (const v of variants(e)) {
    const re = new RegExp(`(^|[^a-z0-9])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i");
    const m = re.exec(lower);
    if (m && (best === -1 || m.index < best)) best = m.index;
  }
  return best;
}

export type MentionAnalysis = {
  brandMentioned: boolean;
  /** 1 = the first brand the answer names, counting your brand and your competitors. */
  position: number | null;
  brands: { name: string; position: number }[];
  citations: { url: string; domain: string; own: boolean }[];
};

/**
 * Finds where the brand and each competitor first appear in an AI answer, and
 * whether any cited source is the brand's own site. Exact text matching only.
 */
export function analyzeMentions(text: string, brand: Entity, competitors: Entity[], citationUrls: string[]): MentionAnalysis {
  const entities = [{ ...brand, own: true }, ...competitors.map((c) => ({ ...c, own: false }))];
  const found = entities
    .map((e) => ({ e, at: firstIndex(text, e) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at);
  const brands = found.map((x, i) => ({ name: x.e.name, position: i + 1 }));
  const own = found.findIndex((x) => x.e.own);
  const brandDomain = brand.domain.replace(/^www\./, "").toLowerCase();
  const seen = new Set<string>();
  const citations = citationUrls
    .filter((u) => {
      if (seen.has(u)) return false;
      seen.add(u);
      return /^https?:\/\//.test(u);
    })
    .map((url) => {
      let domain = "";
      try {
        domain = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
      } catch {}
      return { url, domain, own: domain === brandDomain || domain.endsWith(`.${brandDomain}`) };
    })
    .filter((c) => c.domain);
  const citedOwn = citations.some((c) => c.own);
  return { brandMentioned: own >= 0 || citedOwn, position: own >= 0 ? own + 1 : null, brands, citations };
}
