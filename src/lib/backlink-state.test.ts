import { describe, expect, it } from "vitest";
import { backlinkState } from "./backlink-state";

describe("backlinkState", () => {
  it("separates unchecked, bot-blocked and real results", () => {
    expect(backlinkState({ status: "active", lastCheckedAt: null, lastHttpStatus: null })).toBe("unchecked");
    expect(backlinkState({ status: "active", lastCheckedAt: new Date(), lastHttpStatus: 403 })).toBe("unverified");
    expect(backlinkState({ status: "active", lastCheckedAt: new Date(), lastHttpStatus: 200 })).toBe("active");
    expect(backlinkState({ status: "broken", lastCheckedAt: new Date(), lastHttpStatus: 404 })).toBe("broken");
  });
});
