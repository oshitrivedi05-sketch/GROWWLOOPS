import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;

/** Lazily created so builds and tests don't need a live database. */
let client: ReturnType<typeof drizzle<typeof schema>> | undefined;

export function db() {
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  client ??= drizzle(postgres(url, { max: 10 }), { schema });
  return client;
}

export { schema };
