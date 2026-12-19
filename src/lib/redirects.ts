import { normalizeUrl } from "./url";

/**
 * Only allow redirects to our own pages, so `?next=` can't send people to another site.
 * Accepts "/app/..." style paths; anything else falls back.
 */
export function safeNext(next: string | null | undefined, fallback = "/app") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

/** Where a new account goes: onboarding, carrying the site they typed on the homepage. */
export function afterSignupPath(site: string | null | undefined) {
  const url = site ? normalizeUrl(site) : null;
  return url ? `/onboarding?site=${encodeURIComponent(url)}` : "/onboarding";
}
