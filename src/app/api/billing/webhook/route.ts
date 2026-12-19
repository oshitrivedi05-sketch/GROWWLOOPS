import { services } from "@/server/config";
import { verifyStripeSignature } from "@/server/billing/stripe";
import { syncSubscription } from "@/server/billing/sync";

/**
 * Stripe webhook. The only place a plan becomes paid. Configure it in the Stripe
 * dashboard for: checkout.session.completed, customer.subscription.created,
 * customer.subscription.updated, customer.subscription.deleted.
 */
export async function POST(request: Request) {
  if (!services().stripe) return Response.json({ error: "Billing isn't configured." }, { status: 503 });
  const payload = await request.text();
  if (!verifyStripeSignature(payload, request.headers.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET!.trim()))
    return Response.json({ error: "Invalid signature." }, { status: 400 });

  const event = JSON.parse(payload) as { type: string; data: { object: { object: string; id: string; subscription?: string | null; mode?: string } } };
  const obj = event.data.object;
  try {
    if (event.type === "checkout.session.completed" && obj.mode === "subscription" && obj.subscription) await syncSubscription(obj.subscription);
    else if (event.type.startsWith("customer.subscription.") && obj.object === "subscription") await syncSubscription(obj.id);
  } catch (err) {
    console.error("Stripe webhook failed", event.type, err);
    // A 500 makes Stripe retry later.
    return Response.json({ error: "Webhook processing failed." }, { status: 500 });
  }
  return Response.json({ received: true });
}
