import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Next.js reads .env.local, so migrations read it too (then .env as a fallback).
config({ path: [".env.local", ".env"], quiet: true });

// Migrations need a direct connection: Neon's "-pooler" host can't run DDL in transaction mode reliably.
const url =
  process.env.DATABASE_URL_UNPOOLED ??
  process.env.DATABASE_URL ??
  "postgres://rankbloom:rankbloom@localhost:5432/rankbloom";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
});
