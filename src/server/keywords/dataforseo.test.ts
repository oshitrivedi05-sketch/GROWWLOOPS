import { describe, expect, it } from "vitest";
import { locationName, parseLabsItem } from "./dataforseo";

describe("DataForSEO parsing", () => {
  it("reads flat and nested Labs items", () => {
    expect(parseLabsItem({ keyword: "cold brew", keyword_info: { search_volume: 1000, cpc: 1.2 }, keyword_properties: { keyword_difficulty: 34 }, search_intent_info: { main_intent: "informational" } })).toEqual({
      phrase: "cold brew", volume: 1000, difficulty: 34, cpc: 1.2, intent: "informational",
    });
    expect(parseLabsItem({ keyword_data: { keyword: "x", search_intent_info: { main_intent: "weird" } } })).toEqual({ phrase: "x", volume: null, difficulty: null, cpc: null, intent: null });
    expect(parseLabsItem({})).toBeNull();
  });
  it("maps countries", () => {
    expect(locationName("gb")).toBe("United Kingdom");
    expect(locationName(null)).toBe("United States");
  });
});
