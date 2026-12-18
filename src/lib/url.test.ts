import { describe, expect, it } from "vitest";
import { domainOf, normalizeUrl } from "./url";

describe("normalizeUrl", () => {
  it("adds https and strips trailing slash", () => {
    expect(normalizeUrl("example.com")).toBe("https://example.com");
    expect(normalizeUrl(" https://Example.com/ ")).toBe("https://example.com");
    expect(normalizeUrl("http://shop.example.co.uk/blog/")).toBe("http://shop.example.co.uk/blog");
  });
  it("rejects junk", () => {
    expect(normalizeUrl("")).toBeNull();
    expect(normalizeUrl("not a url")).toBeNull();
    expect(normalizeUrl("localhost")).toBeNull();
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
  });
  it("extracts domains", () => {
    expect(domainOf("https://www.example.com/a")).toBe("example.com");
  });
});
