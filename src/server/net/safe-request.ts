import { fetch } from "undici";
import { assertSafeUrl, getDispatcher, UnsafeUrlError } from "@/server/audit/safe-fetch";

export type SafeRequestInit = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  maxBytes?: number;
};

export type SafeResponse = { status: number; ok: boolean; body: string; headers: Headers };

/**
 * Outbound request to an address a customer gave us (their WordPress site, their
 * webhook). Same protections as the audit fetcher: public addresses only, checked at
 * connect time too, no redirects followed, a timeout and a size cap.
 */
export async function safeRequest(url: string, init: SafeRequestInit = {}): Promise<SafeResponse> {
  const { method = "GET", headers = {}, body, timeoutMs = 15_000, maxBytes = 1_000_000 } = init;
  await assertSafeUrl(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method,
      headers: { "user-agent": "GrowLoop/1.0", ...headers },
      body,
      redirect: "manual",
      signal: controller.signal,
      dispatcher: getDispatcher(),
    });
    const text = await res.text();
    return {
      status: res.status,
      ok: res.ok,
      body: text.length > maxBytes ? text.slice(0, maxBytes) : text,
      headers: res.headers as unknown as Headers,
    };
  } catch (err) {
    if (err instanceof UnsafeUrlError) throw err;
    if (controller.signal.aborted) throw new Error(`No response within ${timeoutMs / 1000} seconds`);
    throw new Error((err as { cause?: { message?: string } })?.cause?.message || (err as Error).message || "Request failed");
  } finally {
    clearTimeout(timer);
  }
}
