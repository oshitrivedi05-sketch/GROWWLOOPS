import dns from "node:dns";
import net from "node:net";
import { Agent, EnvHttpProxyAgent, fetch, type Dispatcher } from "undici";

/**
 * Fetching for the site audit. People type any URL, so every request (and every
 * redirect hop) is checked first: http(s) only, normal ports, and the host must
 * resolve to public internet addresses. The connection itself re-checks the
 * address, so a DNS answer that changes between check and connect is refused too.
 */

export const AUDIT_USER_AGENT = "GrowLoopBot/1.0 (+https://growloop.example/audit)";
/** The robots.txt user-agent token we obey. */
export const AUDIT_BOT_TOKEN = "GrowLoopBot";

export type FetchResult = {
  url: string;
  finalUrl: string;
  /** 0 when the request failed before any response. */
  status: number;
  redirects: { url: string; status: number }[];
  contentType: string;
  xRobotsTag: string;
  body: string;
  bytes: number;
  truncated: boolean;
  /** Milliseconds until the final response's headers arrived. */
  timeMs: number;
  error?: string;
};

export type FetchOptions = { method?: "GET" | "HEAD"; maxBytes?: number; timeoutMs?: number };
export type Fetcher = (url: string, options?: FetchOptions) => Promise<FetchResult>;

export class UnsafeUrlError extends Error {}

const blocked = new net.BlockList();
for (const [ip, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(ip, prefix, "ipv4");
}
for (const [ip, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
  ["2001:db8::", 32],
  ["100::", 64],
] as const) {
  blocked.addSubnet(ip, prefix, "ipv6");
}

/** True only for addresses on the public internet. */
export function isPublicAddress(address: string): boolean {
  const family = net.isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  if (family !== 6) return false;
  const lower = address.toLowerCase();
  // IPv4-mapped (::ffff:a.b.c.d) and NAT64 (64:ff9b::a.b.c.d) carry an IPv4 address inside.
  const embedded = lower.match(/^(?:::ffff:|64:ff9b::)(\d+\.\d+\.\d+\.\d+)$/);
  if (embedded) return isPublicAddress(embedded[1]);
  if (lower.startsWith("::ffff:") || lower.startsWith("64:ff9b::")) return false;
  return !blocked.check(address, "ipv6");
}

/** Throws UnsafeUrlError unless the URL is http(s) on a normal port with a public-looking host. */
export function assertSafeUrlShape(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnsafeUrlError("That isn't a valid URL.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new UnsafeUrlError("Only http and https sites can be audited.");
  if (url.username || url.password) throw new UnsafeUrlError("URLs with a username or password can't be audited.");
  if (url.port && url.port !== "80" && url.port !== "443") throw new UnsafeUrlError("Only sites on the standard ports can be audited.");
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal"))
    throw new UnsafeUrlError("Local addresses can't be audited.");
  if (net.isIP(host) && !isPublicAddress(host)) throw new UnsafeUrlError("Private network addresses can't be audited.");
  if (!net.isIP(host) && !host.includes(".")) throw new UnsafeUrlError("Enter a full domain, like example.com.");
  return url;
}

/** Shape check plus DNS: every address the host resolves to must be public. */
export async function assertSafeUrl(raw: string): Promise<URL> {
  const url = assertSafeUrlShape(raw);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) return url;
  let addresses: dns.LookupAddress[];
  try {
    addresses = await dns.promises.lookup(host, { all: true });
  } catch {
    throw new UnsafeUrlError(`We couldn't find ${host}. Check the spelling.`);
  }
  if (addresses.length === 0 || addresses.some((a) => !isPublicAddress(a.address)))
    throw new UnsafeUrlError("That site points to a private network address, so it can't be audited.");
  return url;
}

/** dns.lookup that refuses non-public answers at connect time. */
export const guardedLookup: net.LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = addresses as unknown as dns.LookupAddress[];
    const bad = list.find((a) => !isPublicAddress(a.address));
    if (bad || list.length === 0) {
      return callback(Object.assign(new Error(`Refused non-public address for ${hostname}`), { code: "EUNSAFE" }), "", 4);
    }
    if ((options as dns.LookupOptions).all) return (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

let dispatcher: Dispatcher | undefined;
export function getDispatcher(): Dispatcher {
  // Behind a corporate/dev proxy, the proxy makes the connection; the DNS check in
  // assertSafeUrl still runs for every hop.
  const proxied = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy;
  dispatcher ??= proxied ? new EnvHttpProxyAgent() : new Agent({ connect: { lookup: guardedLookup } });
  return dispatcher;
}

const MAX_REDIRECTS = 5;

/** The real fetcher used by the audit: safe, size-limited, timed, follows up to 5 redirects. */
export const safeFetch: Fetcher = async (startUrl, { method = "GET", maxBytes = 2_000_000, timeoutMs = 10_000 } = {}) => {
  const result: FetchResult = {
    url: startUrl,
    finalUrl: startUrl,
    status: 0,
    redirects: [],
    contentType: "",
    xRobotsTag: "",
    body: "",
    bytes: 0,
    truncated: false,
    timeMs: 0,
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let current = startUrl;
    for (let hop = 0; ; hop++) {
      await assertSafeUrl(current);
      const started = performance.now();
      const res = await fetch(current, {
        method,
        redirect: "manual",
        signal: controller.signal,
        dispatcher: getDispatcher(),
        headers: { "user-agent": AUDIT_USER_AGENT, accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" },
      });
      result.timeMs = Math.round(performance.now() - started);
      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location) {
        await res.body?.cancel();
        if (hop >= MAX_REDIRECTS) throw new Error("Too many redirects");
        result.redirects.push({ url: current, status: res.status });
        current = new URL(location, current).toString();
        continue;
      }
      result.finalUrl = current;
      result.status = res.status;
      result.contentType = res.headers.get("content-type") ?? "";
      result.xRobotsTag = res.headers.get("x-robots-tag") ?? "";
      if (method === "GET" && res.body) {
        const { text, bytes, truncated } = await readLimited(res.body as unknown as ReadableStream<Uint8Array>, maxBytes);
        result.body = text;
        result.bytes = bytes;
        result.truncated = truncated;
      } else {
        await res.body?.cancel();
        result.bytes = Number(res.headers.get("content-length") ?? 0);
      }
      return result;
    }
  } catch (err) {
    result.error =
      err instanceof UnsafeUrlError
        ? err.message
        : controller.signal.aborted
          ? `No response within ${timeoutMs / 1000} seconds`
          : friendlyNetworkError(err);
    return result;
  } finally {
    clearTimeout(timer);
  }
};

async function readLimited(body: ReadableStream<Uint8Array>, maxBytes: number) {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  let truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      chunks.push(value.subarray(0, value.byteLength - (bytes - maxBytes)));
      truncated = true;
      await reader.cancel();
      break;
    }
    chunks.push(value);
  }
  const text = new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks));
  return { text, bytes, truncated };
}

function friendlyNetworkError(err: unknown): string {
  const cause = (err as { cause?: { code?: string; message?: string } })?.cause;
  const code = cause?.code ?? (err as { code?: string })?.code;
  if (code === "EUNSAFE") return "That site points to a private network address, so it can't be audited.";
  if (code === "ENOTFOUND") return "The site's domain could not be found.";
  if (code === "ECONNREFUSED") return "The site refused the connection.";
  if (code?.startsWith("ERR_TLS") || code?.includes("CERT")) return "The site's security certificate is not valid.";
  return cause?.message || (err as Error)?.message || "The request failed.";
}
