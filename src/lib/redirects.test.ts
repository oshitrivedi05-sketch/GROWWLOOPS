import { describe, expect, it } from "vitest";
import { afterSignupPath, safeNext } from "./redirects";
import { googleAuthEnabled } from "@/server/auth/providers";

describe("safeNext", () => {
  it("keeps paths on our own site", () => {
    expect(safeNext("/app/keywords?x=1")).toBe("/app/keywords?x=1");
  });
  it("rejects other sites and empty values", () => {
    expect(safeNext("https://evil.example")).toBe("/app");
    expect(safeNext("//evil.example")).toBe("/app");
    expect(safeNext("/\\evil.example")).toBe("/app");
    expect(safeNext(null)).toBe("/app");
  });
});

describe("afterSignupPath", () => {
  it("carries a valid site into onboarding", () => {
    expect(afterSignupPath("acme.com")).toBe("/onboarding?site=https%3A%2F%2Facme.com");
  });
  it("drops an invalid site", () => {
    expect(afterSignupPath("not a site")).toBe("/onboarding");
    expect(afterSignupPath(null)).toBe("/onboarding");
  });
});

describe("googleAuthEnabled", () => {
  it("needs both Google credentials", () => {
    expect(googleAuthEnabled({})).toBe(false);
    expect(googleAuthEnabled({ GOOGLE_CLIENT_ID: "id" })).toBe(false);
    expect(googleAuthEnabled({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "s" })).toBe(true);
  });
});
