import { sql } from "drizzle-orm";
import { db } from "@/db";

export type RateLimitResult = { allowed: boolean; retryAfter: number | null; count: number };

/**
 * Fixed-window rate limit stored in Postgres, so it holds across every server
 * instance (Vercel runs many). One atomic statement: count and check together.
 */
export async function consumeRateLimit(key: string, max: number, windowSeconds: number): Promise<RateLimitResult> {
  const rows = await db().execute<{ count: number; elapsed: number }>(sql`
    insert into rate_limits (key, count, window_start) values (${key}, 1, now())
    on conflict (key) do update set
      count = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then 1 else rate_limits.count + 1 end,
      window_start = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then now() else rate_limits.window_start end
    returning count, extract(epoch from (now() - window_start))::float as elapsed
  `);
  const row = rows[0];
  const count = Number(row.count);
  const allowed = count <= max;
  return { allowed, count, retryAfter: allowed ? null : Math.max(1, Math.ceil(windowSeconds - Number(row.elapsed))) };
}

export class RateLimitError extends Error {
  constructor(public retryAfter: number) {
    const minutes = Math.ceil(retryAfter / 60);
    super(retryAfter < 90 ? `Too many requests. Try again in ${retryAfter} seconds.` : `Too many requests. Try again in ${minutes} minutes.`);
  }
}

/** Throws RateLimitError when the limit is reached. */
export async function enforceRateLimit(key: string, max: number, windowSeconds: number) {
  const result = await consumeRateLimit(key, max, windowSeconds);
  if (!result.allowed) throw new RateLimitError(result.retryAfter ?? windowSeconds);
}
