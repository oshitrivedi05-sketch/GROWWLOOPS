import { describe, expect, it } from "vitest";
import { monthGrid, parseMonth, shiftMonth } from "./calendar";

describe("calendar", () => {
  it("builds Monday-first weeks covering the month", () => {
    const weeks = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(weeks[0][0]).toBe("2026-11-30");
    expect(weeks[0][1]).toBe("2026-12-01");
    expect(weeks.flat()).toContain("2026-12-31");
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });
  it("parses and shifts months", () => {
    expect(parseMonth("2027-02")).toEqual({ year: 2027, month: 1 });
    expect(parseMonth("junk", new Date("2026-12-19T00:00:00Z"))).toEqual({ year: 2026, month: 11 });
    expect(shiftMonth(2026, 11, 1)).toBe("2027-01");
    expect(shiftMonth(2026, 0, -1)).toBe("2025-12");
  });
});
