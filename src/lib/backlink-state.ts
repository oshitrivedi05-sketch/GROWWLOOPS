/** HTTP statuses that mean "the site blocked our checker", not "the link is gone". */
export const CHECKER_BLOCKED = [401, 403, 429, 503];

type Link = { status: "active" | "lost" | "broken"; lastCheckedAt: Date | null; lastHttpStatus: number | null };

/** What GrowLoop actually knows about a backlink right now. */
export function backlinkState(l: Link): "unchecked" | "unverified" | "active" | "lost" | "broken" {
  if (!l.lastCheckedAt) return "unchecked";
  if (l.lastHttpStatus !== null && CHECKER_BLOCKED.includes(l.lastHttpStatus)) return "unverified";
  return l.status;
}
