import { describe, expect, it } from "vitest";
import type { FetchResult } from "@/server/audit/safe-fetch";
import { checkBacklink, linksTo } from "./check";

const page = (body: string, status = 200, extra: Partial<FetchResult> = {}): FetchResult => ({
  url: "https://blog.example.org/post", finalUrl: "https://blog.example.org/post", status, redirects: [], contentType: "text/html", xRobotsTag: "", body, bytes: body.length, truncated: false, timeMs: 5, ...extra,
});

describe("linksTo", () => {
  it("matches root domains and exact pages", () => {
    expect(linksTo("https://www.acme.com/pricing", "https://x.org", "https://acme.com")).toBe(true);
    expect(linksTo("https://acme.com/blog/a/", "https://x.org", "https://acme.com/blog/a")).toBe(true);
    expect(linksTo("https://acme.com/blog/b", "https://x.org", "https://acme.com/blog/a")).toBe(false);
    expect(linksTo("/local", "https://x.org", "https://acme.com")).toBe(false);
    expect(linksTo("mailto:a@acme.com", "https://x.org", "https://acme.com")).toBe(false);
  });
});

describe("checkBacklink", () => {
  it("finds an active followed link with anchor text", async () => {
    const r = await checkBacklink("https://blog.example.org/post", "https://acme.com", async () => page('<p><a href="https://acme.com/">Acme  coffee</a></p>'));
    expect(r).toMatchObject({ status: "active", anchor: "Acme coffee", nofollow: false, httpStatus: 200 });
  });
  it("detects nofollow and lost and broken links", async () => {
    expect((await checkBacklink("u", "https://acme.com", async () => page('<a rel="nofollow ugc" href="https://acme.com">x</a>'))).nofollow).toBe(true);
    expect((await checkBacklink("u", "https://acme.com", async () => page("<a href='https://other.com'>x</a>"))).status).toBe("lost");
    expect((await checkBacklink("u", "https://acme.com", async () => page("", 404))).status).toBe("broken");
    expect((await checkBacklink("u", "https://acme.com", async () => page("", 0, { error: "No response within 15 seconds" }))).detail).toContain("No response");
  });
});

describe("blocked checkers", () => {
  it("reports bot-blocked pages as unverified, not broken", async () => {
    const { checkBacklink } = await import("./check");
    const r = await checkBacklink("https://a.example/post", "https://me.example/", async () => ({ status: 403, error: null, body: "", contentType: "text/html", finalUrl: "https://a.example/post", xRobotsTag: "" }) as never);
    expect(r.status).toBe("unverified");
    expect(r.httpStatus).toBe(403);
  });
});
