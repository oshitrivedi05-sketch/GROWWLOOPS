export type Intent = "informational" | "commercial" | "transactional" | "navigational";

const RULES: { intent: Intent; patterns: RegExp[] }[] = [
  { intent: "transactional", patterns: [/\b(buy|order|purchase|price|prices|pricing|cost|cheap|discount|coupon|deal|deals|for sale|shop|subscribe|sign up|signup|download|free trial|quote|hire|book|booking|near me)\b/] },
  { intent: "commercial", patterns: [/\b(best|top \d*|vs\.?|versus|review|reviews|compare|comparison|alternative|alternatives|alternatives to|competitors?|recommended|which is better|rated)\b/] },
  { intent: "navigational", patterns: [/\b(login|log in|sign in|official site|website|app|dashboard|account|customer service|contact|phone number|support)\b/, /\.(com|io|net|org|co)\b/] },
  { intent: "informational", patterns: [/^(how|what|why|when|where|who|which|can|does|do|is|are|should|will)\b/, /\b(guide|tutorial|tips|ideas|examples?|meaning|definition|learn|ways to|steps|checklist|explained)\b/] },
];

/**
 * Rule-based search intent from the wording of the phrase. Fast and free, but a
 * heuristic: it's labelled as such in the app, and provider data wins when available.
 */
export function classifyIntent(phrase: string): Intent {
  const p = phrase.toLowerCase().trim();
  for (const rule of RULES) if (rule.patterns.some((re) => re.test(p))) return rule.intent;
  return "informational";
}

export const INTENT_LABELS: Record<Intent, string> = {
  informational: "Informational",
  commercial: "Commercial",
  transactional: "Transactional",
  navigational: "Navigational",
};
