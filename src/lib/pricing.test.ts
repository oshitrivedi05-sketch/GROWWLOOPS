import { describe, expect, it } from "vitest";
import { plans, yearlySavingsPercent } from "./pricing";

describe("plans", () => {
  it("has unique ids and exactly one highlighted plan", () => {
    expect(new Set(plans.map((p) => p.id)).size).toBe(plans.length);
    expect(plans.filter((p) => p.highlighted)).toHaveLength(1);
  });
  it("yearly is always cheaper than monthly", () => {
    for (const p of plans) {
      expect(p.yearly).toBeLessThan(p.monthly);
      expect(yearlySavingsPercent(p)).toBeGreaterThan(0);
    }
  });
  it("limits and prices grow with each tier", () => {
    for (let i = 1; i < plans.length; i++) {
      expect(plans[i].limits.articlesPerMonth).toBeGreaterThan(plans[i - 1].limits.articlesPerMonth);
      expect(plans[i].monthly).toBeGreaterThan(plans[i - 1].monthly);
    }
  });
});
