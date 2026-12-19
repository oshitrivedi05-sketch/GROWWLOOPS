import { services } from "@/server/config";
import type { Intent } from "@/lib/intent";

export class DataForSeoNotConfiguredError extends Error {
  constructor() {
    super("Keyword metrics need DataForSEO (DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD).");
  }
}

export type KeywordMetrics = { phrase: string; volume: number | null; difficulty: number | null; cpc: number | null; intent: Intent | null };

const LOCATIONS: Record<string, string> = {
  US: "United States", GB: "United Kingdom", CA: "Canada", AU: "Australia", IN: "India", IE: "Ireland", NZ: "New Zealand",
  DE: "Germany", FR: "France", ES: "Spain", IT: "Italy", NL: "Netherlands", BR: "Brazil", MX: "Mexico", SG: "Singapore", ZA: "South Africa",
};

export function locationName(country?: string | null) {
  return LOCATIONS[(country ?? "US").toUpperCase()] ?? "United States";
}

async function post<T>(path: string, payload: unknown): Promise<T> {
  if (!services().dataforseo) throw new DataForSeoNotConfiguredError();
  const auth = Buffer.from(`${process.env.DATAFORSEO_LOGIN}:${process.env.DATAFORSEO_PASSWORD}`).toString("base64");
  const res = await fetch(`https://api.dataforseo.com${path}`, {
    method: "POST",
    headers: { authorization: `Basic ${auth}`, "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45_000),
  });
  if (res.status === 401) throw new Error("DataForSEO rejected the login. Check DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD.");
  if (!res.ok) throw new Error(`DataForSEO returned an error (${res.status}).`);
  const data = (await res.json()) as { status_code?: number; status_message?: string; tasks?: { status_code?: number; status_message?: string; result?: unknown[] }[] };
  const task = data.tasks?.[0];
  if (!task || (task.status_code && task.status_code >= 40000)) throw new Error(`DataForSEO: ${task?.status_message ?? data.status_message ?? "request failed"}`);
  return (task.result ?? []) as T;
}

type LabsItem = {
  keyword?: string;
  keyword_data?: LabsItem;
  keyword_info?: { search_volume?: number | null; cpc?: number | null };
  keyword_properties?: { keyword_difficulty?: number | null };
  search_intent_info?: { main_intent?: string | null };
};

const INTENTS = new Set(["informational", "commercial", "transactional", "navigational"]);

/** Reads one DataForSEO Labs keyword item (shape shared by keyword_ideas and keyword_overview). */
export function parseLabsItem(raw: LabsItem): KeywordMetrics | null {
  const item = raw.keyword_data ?? raw;
  if (!item.keyword) return null;
  const intent = item.search_intent_info?.main_intent ?? null;
  return {
    phrase: item.keyword,
    volume: item.keyword_info?.search_volume ?? null,
    difficulty: item.keyword_properties?.keyword_difficulty ?? null,
    cpc: item.keyword_info?.cpc ?? null,
    intent: intent && INTENTS.has(intent) ? (intent as Intent) : null,
  };
}

/** Related keyword ideas with real Google metrics. */
export async function keywordIdeas(seed: string, opts: { country?: string | null; language: string; limit?: number }) {
  const result = await post<{ items?: LabsItem[] }[]>("/v3/dataforseo_labs/google/keyword_ideas/live", [
    { keywords: [seed], location_name: locationName(opts.country), language_code: opts.language || "en", limit: opts.limit ?? 50, include_serp_info: false },
  ]);
  return (result[0]?.items ?? []).map(parseLabsItem).filter((x): x is KeywordMetrics => Boolean(x));
}

/** Metrics for up to 700 saved phrases at once. */
export async function keywordOverview(phrases: string[], opts: { country?: string | null; language: string }) {
  const result = await post<{ items?: LabsItem[] }[]>("/v3/dataforseo_labs/google/keyword_overview/live", [
    { keywords: phrases.slice(0, 700), location_name: locationName(opts.country), language_code: opts.language || "en" },
  ]);
  return (result[0]?.items ?? []).map(parseLabsItem).filter((x): x is KeywordMetrics => Boolean(x));
}
