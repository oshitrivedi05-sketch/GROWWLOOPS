import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { formEncode, planForPrice, priceEnvName, subscriptionState, verifyStripeSignature } from "./stripe";

const env = { STRIPE_PRICE_STARTER_MONTHLY: "price_s_m", STRIPE_PRICE_GROWTH_YEARLY: "price_g_y" };

describe("stripe helpers", () => {
  it("maps price ids to plans", () => {
    expect(priceEnvName("agency", "year")).toBe("STRIPE_PRICE_AGENCY_YEARLY");
    expect(planForPrice("price_g_y", env)).toEqual({ plan: "growth", interval: "year" });
    expect(planForPrice("price_unknown", env)).toBeNull();
  });

  it("form-encodes nested params the way Stripe expects", () => {
    const out = formEncode({ mode: "subscription", line_items: [{ price: "p", quantity: 1 }], metadata: { a: "b" }, skip: undefined });
    expect(out.toString()).toBe("mode=subscription&line_items%5B0%5D%5Bprice%5D=p&line_items%5B0%5D%5Bquantity%5D=1&metadata%5Ba%5D=b");
  });

  it("reads plan and period end from the subscription item", () => {
    const s = subscriptionState(
      { id: "sub", customer: "cus", status: "active", cancel_at_period_end: true, items: { data: [{ price: { id: "price_s_m" }, current_period_end: 1_800_000_000 }] } },
      env,
    );
    expect(s).toEqual({ plan: "starter", interval: "month", status: "active", cancelAtPeriodEnd: true, currentPeriodEnd: new Date(1_800_000_000_000) });
  });

  it("verifies webhook signatures and rejects tampering and old events", () => {
    const secret = "whsec_test";
    const payload = '{"id":"evt_1"}';
    const now = 1_700_000_000_000;
    const t = now / 1000;
    const sig = createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
    expect(verifyStripeSignature(payload, `t=${t},v1=${sig}`, secret, 300, now)).toBe(true);
    expect(verifyStripeSignature(payload + " ", `t=${t},v1=${sig}`, secret, 300, now)).toBe(false);
    expect(verifyStripeSignature(payload, `t=${t},v1=${sig}`, "whsec_other", 300, now)).toBe(false);
    expect(verifyStripeSignature(payload, `t=${t},v1=${sig}`, secret, 300, now + 301_000)).toBe(false);
    expect(verifyStripeSignature(payload, null, secret)).toBe(false);
  });
});
