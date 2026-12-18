import { describe, expect, it } from "vitest";
import { cn, formatCompact, percentChange, slugify } from "./utils";

describe("utils", () => {
  it("merges tailwind classes with later ones winning", () => {
    expect(cn("px-2 text-sm", "px-4")).toBe("text-sm px-4");
  });
  it("formats compact numbers", () => {
    expect(formatCompact(950)).toBe("950");
    expect(formatCompact(4821)).toBe("4.8k");
    expect(formatCompact(1_250_000)).toBe("1.3m");
  });
  it("computes percent change", () => {
    expect(percentChange(100, 150)).toBe(50);
    expect(percentChange(200, 150)).toBe(-25);
    expect(percentChange(0, 0)).toBe(0);
    expect(percentChange(0, 10)).toBe(100);
  });
  it("slugifies titles", () => {
    expect(slugify("  Best CRM for Freelancers (2027)! ")).toBe("best-crm-for-freelancers-2027");
    expect(slugify("Café & Crème")).toBe("cafe-creme");
  });
});
