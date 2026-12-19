/**
 * Simple in-memory limit on audits per visitor, so the public audit page can't be
 * used to hammer other sites. Resets when the server restarts; it moves to the
 * database or Redis once those are connected.
 */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const hits = new Map<string, number[]>();
  return function check(key: string, now = Date.now()) {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return { ok: false as const, retryAfterMs: windowMs - (now - recent[0]) };
    }
    recent.push(now);
    hits.set(key, recent);
    return { ok: true as const, remaining: limit - recent.length };
  };
}
