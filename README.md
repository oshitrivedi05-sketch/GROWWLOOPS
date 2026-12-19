# GrowLoop

AI SEO and GEO platform: plans, writes and publishes search-ready content, audits sites, tracks keywords and backlinks, and measures how often ChatGPT, Claude and Perplexity recommend a brand.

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

Then put two secrets in `.env.local`, `BETTER_AUTH_SECRET=` and `ENCRYPTION_KEY=`. This prints one:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Sign up at `/signup`. Each new account gets its own workspace on the 7-day trial, then
adds a website at `/onboarding`. Everything signed-in lives under `/app`.

### What needs an outside service

Every feature works without paid services except the ones below, which show
"not connected" until their keys are set (see `.env.example`):

| Feature | Needs |
| --- | --- |
| AI briefs and articles, AI keyword ideas, Claude visibility | `ANTHROPIC_API_KEY` |
| ChatGPT visibility | `OPENAI_API_KEY` |
| Perplexity visibility | `PERPLEXITY_API_KEY` |
| Search volume, difficulty, CPC | `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD` |
| Password reset emails | `RESEND_API_KEY`, `EMAIL_FROM` (locally the link prints to the console) |
| Paid plans | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_*` |
| Google sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |

Stripe: create a product with monthly and yearly prices for each plan, put the price ids
in `STRIPE_PRICE_*`, and add a webhook endpoint at `<your app>/api/billing/webhook` for
`checkout.session.completed` and `customer.subscription.created/updated/deleted`. A plan
only changes when a signature-verified webhook says so. Enable the customer portal in
Stripe's settings so "Manage subscription" works. Locally: `stripe listen --forward-to localhost:3000/api/billing/webhook`.

The free site audit at `/audit` works without the database: it crawls up to 25 pages
and runs 30 checks (code in `src/server/audit/`).

Open `/styleguide` to see the design system.

## Deploying to Vercel

1. Create a Postgres database (Neon or Supabase free tiers work) and run
   `DATABASE_URL=... pnpm db:migrate` against it once, and after every new migration.
2. In Vercel, Project Settings, Environment Variables, add `DATABASE_URL`,
   `BETTER_AUTH_SECRET`, `ENCRYPTION_KEY`, `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL`
   (both your production URL), plus any optional keys you want to turn on.
3. Push to `main`. Vercel builds and deploys.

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
  app/(marketing)/     Public site, pricing, free audit
  app/(auth)/          Log in, sign up, forgot and reset password
  app/(product)/app/   Signed-in app: overview, audits, articles, calendar, keywords,
                       backlinks, AI visibility, websites, billing, settings
  app/api/             Audit, content generation, visibility runs, Stripe webhook, auth
  components/          UI kit, marketing, app and audit components
  db/                  Drizzle schema and client
  lib/                 Pure helpers (pricing, markdown, intent, exports...), all tested
  server/              Auth, AI, audit engine, billing, keywords, backlinks, publishing,
                       visibility, rate limiting, usage limits and server actions
  proxy.ts             Sends logged-out visitors of /app and /onboarding to /login
drizzle/               SQL migrations
```

Every query is scoped to the signed-in workspace (`src/server/context.ts`), so people only
see their own data. Plan limits are metered in `usage_events`; rate limits live in Postgres.
