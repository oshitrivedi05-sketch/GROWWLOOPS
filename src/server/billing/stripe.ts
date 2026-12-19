import { createHmac, timingSafeEqual } from "node:crypto";
import type { PlanId } from "@/lib/pricing";

/**
 * Stripe over its REST API (no SDK dependency). Everything here is server-only and
 * reads keys from the environment. Nothing in GrowLoop marks a plan as paid except a
 * signature-verified webhook from Stripe.
 */
type Env = Record<string, string | undefined>;
export type Interval = "month" | "year";

export class BillingNotConfiguredError extends Error {
  constructor() {
    super("Payments aren't set up on this GrowLoop installation yet.");
  }
}

/** Env var holding the Stripe price for a plan and interval, e.g. STRIPE_PRICE_GROWTH_YEARLY. */
export function priceEnvName(plan: PlanId, interval: Interval) {
  return `STRIPE_PRICE_${plan.toUpperCase()}_${interval === "month" ? "MONTHLY" : "YEARLY"}`;
}

export function priceIdFor(plan: PlanId, interval: Interval, env: Env = process.env) {
  return env[priceEnvName(plan, interval)]?.trim() || null;
}

/** Reverse lookup: which plan and interval a Stripe price id belongs to. */
export function planForPrice(priceId: string, env: Env = process.env): { plan: PlanId; interval: Interval } | null {
  for (const plan of ["starter", "growth", "agency"] as const)
    for (const interval of ["month", "year"] as const)
      if (priceIdFor(plan, interval, env) === priceId) return { plan, interval };
  return null;
}

function secretKey() {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) throw new BillingNotConfiguredError();
  return key;
}

/** Flattens nested params into Stripe's form encoding: a[b][0][c]=v. */
export function formEncode(params: Record<string, unknown>, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((item, i) => (typeof item === "object" ? formEncode(item as Record<string, unknown>, `${key}[${i}]`, out) : out.append(`${key}[${i}]`, String(item))));
    else if (typeof v === "object") formEncode(v as Record<string, unknown>, key, out);
    else out.append(key, String(v));
  }
  return out;
}

export class StripeError extends Error {}

async function stripe<T>(method: "GET" | "POST", path: string, params?: Record<string, unknown>, idempotencyKey?: string): Promise<T> {
  const body = params && method === "POST" ? formEncode(params) : undefined;
  const url = `https://api.stripe.com/v1${path}${params && method === "GET" ? `?${formEncode(params)}` : ""}`;
  const res = await fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${secretKey()}`,
      "content-type": "application/x-www-form-urlencoded",
      ...(idempotencyKey ? { "idempotency-key": idempotencyKey } : {}),
    },
    body,
    signal: AbortSignal.timeout(20_000),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  if (!res.ok) {
    console.error("Stripe error", res.status, json.error?.message);
    throw new StripeError("Stripe couldn't complete that request. Please try again, or contact support if it keeps happening.");
  }
  return json as T;
}

export type StripeSubscription = {
  id: string;
  customer: string;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end?: number;
  metadata?: Record<string, string>;
  items: { data: { price: { id: string }; current_period_end?: number }[] };
};

export async function createCheckoutSession(opts: {
  priceId: string;
  workspaceId: string;
  customerId: string | null;
  email: string;
  successUrl: string;
  cancelUrl: string;
}) {
  return stripe<{ id: string; url: string }>("POST", "/checkout/sessions", {
    mode: "subscription",
    line_items: [{ price: opts.priceId, quantity: 1 }],
    client_reference_id: opts.workspaceId,
    customer: opts.customerId ?? undefined,
    customer_email: opts.customerId ? undefined : opts.email,
    allow_promotion_codes: true,
    metadata: { workspace_id: opts.workspaceId },
    subscription_data: { metadata: { workspace_id: opts.workspaceId } },
    success_url: opts.successUrl,
    cancel_url: opts.cancelUrl,
  });
}

export async function createPortalSession(customerId: string, returnUrl: string) {
  return stripe<{ url: string }>("POST", "/billing_portal/sessions", { customer: customerId, return_url: returnUrl });
}

export async function getSubscription(id: string) {
  return stripe<StripeSubscription>("GET", `/subscriptions/${encodeURIComponent(id)}`);
}

/** What GrowLoop stores about a subscription, derived only from Stripe's own object. */
export function subscriptionState(sub: StripeSubscription, env: Env = process.env) {
  const item = sub.items?.data?.[0];
  const match = item ? planForPrice(item.price.id, env) : null;
  const periodEnd = item?.current_period_end ?? sub.current_period_end;
  return {
    plan: match?.plan ?? null,
    interval: match?.interval ?? null,
    status: sub.status,
    cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
    currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
  };
}

/**
 * Verifies a Stripe-Signature header: t=timestamp,v1=hex HMAC-SHA256 of `${t}.${payload}`
 * with the endpoint secret. Rejects anything older than `toleranceSeconds`.
 */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, toleranceSeconds = 300, now = Date.now()) {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.trim().split("=") as [string, string]);
  const t = Number(parts.find(([k]) => k === "t")?.[1]);
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!Number.isFinite(t) || signatures.length === 0) return false;
  if (Math.abs(now / 1000 - t) > toleranceSeconds) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex"));
  return signatures.some((sig) => {
    const given = Buffer.from(sig);
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
