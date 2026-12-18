# GrowLoop

AI SEO and GEO platform: plans, writes and publishes search-ready content, audits sites, tracks keywords and backlinks, and measures how often ChatGPT, Gemini and Claude recommend a brand.

> The product name lives in `src/lib/site.ts`.

## Requirements

- Node.js 22+ and pnpm (`npm i -g pnpm`)
- Docker Desktop (for the local Postgres database)

## Getting started

```bash
pnpm install
cp .env.example .env.local      # on Windows: copy .env.example .env.local
docker compose up -d            # starts Postgres on localhost:5432
pnpm db:migrate                 # creates the tables
pnpm dev                        # http://localhost:3000
```

Open `/styleguide` to see the design system.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` / `pnpm start` | Production build and serve |
| `pnpm test` | Unit and component tests (Vitest) |
| `pnpm lint` / `pnpm typecheck` | ESLint and TypeScript checks |
| `pnpm db:generate` | Create a migration after editing `src/db/schema.ts` |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:studio` | Browse the database |

## Structure

```
src/
  app/                 Next.js routes (marketing site, app, API)
  components/ui/       Design system components
  components/brand/    Logo and brand assets
  db/                  Drizzle schema and client
  lib/                 Shared utilities and site config
drizzle/               SQL migrations
```

## Roadmap

| Phase | Module | Status |
| --- | --- | --- |
| 0 | Foundation: app, design system, database, tests | Done |
| 1 | Marketing landing page and pricing | Done |
| 2 | Authentication and onboarding | Next |
| 3 | Dashboard shell and SEO analytics | |
| 4 | Keyword research and rank tracking | |
| 5 | AI blog generation and content calendar | |
| 6 | Content management and publishing | |
| 7 | Technical SEO audits | |
| 8 | AI search visibility tracking | |
| 9 | Backlink management | |
| 10 | Subscription and settings | |
| 11 | Hardening and deploy | |
