import { describe, expect, it } from "vitest";
import { analyzeMentions } from "./mentions";

const brand = { name: "Acme Coffee", domain: "acmecoffee.com" };
const rivals = [{ name: "Bean Bros", domain: "beanbros.com" }, { name: "Roastery", domain: "roastery.io" }];

describe("analyzeMentions", () => {
  it("ranks brands by first mention and flags own citations", () => {
    const r = analyzeMentions("Top picks: Bean Bros, then Acme Coffee. Roastery is pricey.", brand, rivals, ["https://www.acmecoffee.com/beans", "https://x.com/a", "https://x.com/a"]);
    expect(r.brandMentioned).toBe(true);
    expect(r.position).toBe(2);
    expect(r.brands.map((b) => b.name)).toEqual(["Bean Bros", "Acme Coffee", "Roastery"]);
    expect(r.citations).toHaveLength(2);
    expect(r.citations[0].own).toBe(true);
  });

  it("matches the domain and avoids partial words", () => {
    expect(analyzeMentions("Try acmecoffee.com for beans", brand, [], []).position).toBe(1);
    expect(analyzeMentions("Nothing relevant here, acmecoffeehouse sells mugs", brand, [], []).brandMentioned).toBe(false);
  });

  it("counts a citation of your site as visibility even without a name mention", () => {
    const r = analyzeMentions("Here are some options.", brand, [], ["https://acmecoffee.com/guide"]);
    expect(r.brandMentioned).toBe(true);
    expect(r.position).toBeNull();
  });
});
