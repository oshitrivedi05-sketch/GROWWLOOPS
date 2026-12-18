/**
 * Normalize user-typed website input to an https origin URL.
 * Returns null for anything that isn't a plausible public hostname.
 */
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(host)) return null;
  if (host.startsWith("-") || host.includes("..")) return null;
  return `${url.protocol}//${host}${url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "")}`;
}

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
