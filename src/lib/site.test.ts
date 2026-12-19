import { describe, expect, it } from "vitest";
import { resolveSiteUrl } from "./site";

describe("resolveSiteUrl", () => {
  it("uses localhost for local development", () => {
    expect(resolveSiteUrl({})).toBe("http://localhost:3000");
  });

  it("uses NEXT_PUBLIC_APP_URL first, everywhere", () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_APP_URL: "http://localhost:4000" })).toBe("http://localhost:4000");
    expect(
      resolveSiteUrl({
        NEXT_PUBLIC_APP_URL: "https://growloop.com/",
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "growwloops.vercel.app",
      }),
    ).toBe("https://growloop.com");
  });

  it("uses the production domain on Vercel production", () => {
    expect(
      resolveSiteUrl({
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "growwloops.vercel.app",
        VERCEL_URL: "growwloops-abc123.vercel.app",
      }),
    ).toBe("https://growwloops.vercel.app");
  });

  it("uses the deployment's own address on Vercel previews", () => {
    expect(
      resolveSiteUrl({
        VERCEL_ENV: "preview",
        VERCEL_PROJECT_PRODUCTION_URL: "growwloops.vercel.app",
        VERCEL_URL: "growwloops-git-feature.vercel.app",
      }),
    ).toBe("https://growwloops-git-feature.vercel.app");
  });

  it("ignores a blank NEXT_PUBLIC_APP_URL", () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_APP_URL: "  ", VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "growwloops.vercel.app" })).toBe(
      "https://growwloops.vercel.app",
    );
  });
});
