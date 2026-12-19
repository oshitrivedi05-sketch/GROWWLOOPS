import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;

/** Lazily created so builds and tests don't need a live database. */
let client: ReturnType<typeof drizzle<typeof schema>> | undefined;

export function db() {
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  // Serverless functions each hold their own pool, so keep it small on Vercel.
  // Transaction-mode poolers (Neon "-pooler" hosts, Supabase port 6543) don't support prepared statements.
  const pooled = /-pooler\.|:6543\//.test(url) || process.env.DATABASE_POOLED === "true";
  const max = Number(process.env.DATABASE_POOL_MAX) || (process.env.VERCEL ? 3 : 10);
  client ??= drizzle(postgres(url, { max, prepare: !pooled }), { schema });
  return client;
}

export { schema };
