type Env = Record<string, string | undefined>;

const LOCAL_URL = "http://localhost:3000";

/**
 * The public address of this site, without a trailing slash. In order:
 * 1. NEXT_PUBLIC_APP_URL, when set (use this for a custom domain).
 * 2. On Vercel production: the project's production domain, set by Vercel.
 * 3. On Vercel previews: that deployment's own address, set by Vercel.
 * 4. Otherwise local development: http://localhost:3000.
 */
export function resolveSiteUrl(env: Env = process.env): string {
  const explicit = env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return withProtocol(explicit);
  if (env.VERCEL_ENV === "production" && env.VERCEL_PROJECT_PRODUCTION_URL)
    return withProtocol(env.VERCEL_PROJECT_PRODUCTION_URL);
  if (env.VERCEL_URL) return withProtocol(env.VERCEL_URL);
  return LOCAL_URL;
}

/** Vercel gives bare host names ("my-app.vercel.app"); add https:// and drop trailing slashes. */
function withProtocol(value: string) {
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  return url.replace(/\/+$/, "");
}

/** Central brand config. Rename the product here. */
export const site = {
  name: "GrowLoop",
  tagline: "Grow organic traffic from Google and AI search.",
  description:
    "GrowLoop plans, writes and publishes search-ready content, audits your site, tracks keywords and shows when ChatGPT, Claude and Perplexity recommend you.",
  url: resolveSiteUrl(),
  supportEmail: "support@growloop.example",
} as const;
