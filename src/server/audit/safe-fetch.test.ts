import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limit";
import { assertSafeUrlShape, guardedLookup, isPublicAddress } from "./safe-fetch";

describe("isPublicAddress", () => {
  it.each(["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1", "64:ff9b::a00:1"])(
    "blocks %s",
    (ip) => expect(isPublicAddress(ip)).toBe(false),
  );
  it.each(["8.8.8.8", "104.16.212.131", "2606:4700::6810:d483", "::ffff:8.8.8.8"])("allows %s", (ip) =>
    expect(isPublicAddress(ip)).toBe(true),
  );
  it("rejects things that aren't IPs", () => expect(isPublicAddress("acme.com")).toBe(false));
});

describe("assertSafeUrlShape", () => {
  it("accepts normal sites", () => {
    expect(assertSafeUrlShape("https://acme.com/blog").hostname).toBe("acme.com");
    expect(assertSafeUrlShape("http://acme.com:80/").hostname).toBe("acme.com");
  });
  it.each([
    ["ftp://acme.com", /http and https/],
    ["https://user:pw@acme.com", /username or password/],
    ["https://acme.com:8080", /standard ports/],
    ["http://localhost/", /Local addresses/],
    ["http://printer.local/", /Local addresses/],
    ["http://10.0.0.5/", /Private network/],
    ["http://[::1]/", /Private network/],
    ["http://intranet/", /full domain/],
  ])("refuses %s", (url, message) => {
    expect(() => assertSafeUrlShape(url)).toThrow(message);
  });
});

describe("guardedLookup", () => {
  it("refuses hosts that resolve to private addresses at connect time", async () => {
    const err = await new Promise<NodeJS.ErrnoException | null>((resolve) =>
      guardedLookup("localhost", {}, (e) => resolve(e)),
    );
    expect(err?.code).toBe("EUNSAFE");
  });
});

describe("rate limiter", () => {
  it("allows up to the limit per window", () => {
    const check = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(check("a", 0).ok).toBe(true);
    expect(check("a", 10).ok).toBe(true);
    const third = check("a", 20);
    expect(third).toEqual({ ok: false, retryAfterMs: 980 });
    expect(check("b", 20).ok).toBe(true);
    expect(check("a", 1001).ok).toBe(true);
  });
});
