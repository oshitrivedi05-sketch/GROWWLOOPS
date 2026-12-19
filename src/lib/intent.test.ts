import { describe, expect, it } from "vitest";
import { classifyIntent } from "./intent";

describe("classifyIntent", () => {
  it.each([
    ["how to make cold brew", "informational"],
    ["cold brew ratio guide", "informational"],
    ["best cold brew maker", "commercial"],
    ["chemex vs v60", "commercial"],
    ["buy cold brew concentrate", "transactional"],
    ["coffee shop near me", "transactional"],
    ["shopify login", "navigational"],
    ["cold brew", "informational"],
  ])("%s → %s", (phrase, intent) => {
    expect(classifyIntent(phrase)).toBe(intent);
  });
});
