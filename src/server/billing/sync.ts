import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSubscription, subscriptionState, type StripeSubscription } from "./stripe";

const ENDED = new Set(["canceled", "incomplete_expired", "unpaid"]);

/** Finds the workspace a Stripe subscription belongs to: by our metadata first, then by customer id. */
async function workspaceFor(sub: StripeSubscription) {
  const byMeta = sub.metadata?.workspace_id;
  if (byMeta) {
    const [w] = await db().select().from(schema.workspaces).where(eq(schema.workspaces.id, byMeta)).limit(1);
    if (w) return w;
  }
  const [w] = await db().select().from(schema.workspaces).where(eq(schema.workspaces.stripeCustomerId, sub.customer)).limit(1);
  return w ?? null;
}

/**
 * Copies a subscription's real state from Stripe onto the workspace. Always re-reads
 * the subscription from Stripe, so out-of-order webhooks still end on the latest state.
 */
export async function syncSubscription(subscriptionId: string) {
  const sub = await getSubscription(subscriptionId);
  const workspace = await workspaceFor(sub);
  if (!workspace) {
    console.warn("Stripe subscription with no matching workspace", sub.id);
    return null;
  }
  // A workspace that moved to a newer subscription ignores events about an older one.
  if (workspace.stripeSubscriptionId && workspace.stripeSubscriptionId !== sub.id && ENDED.has(sub.status)) return workspace.id;

  const state = subscriptionState(sub);
  if (!state.plan) console.error("Stripe price on subscription isn't one of the STRIPE_PRICE_* values", sub.id);
  const ended = ENDED.has(state.status);
  await db()
    .update(schema.workspaces)
    .set({
      stripeCustomerId: sub.customer,
      stripeSubscriptionId: sub.id,
      subscriptionStatus: state.status,
      billingInterval: state.interval,
      currentPeriodEnd: state.currentPeriodEnd,
      cancelAtPeriodEnd: state.cancelAtPeriodEnd,
      plan: ended ? "free" : (state.plan ?? workspace.plan),
      updatedAt: new Date(),
    })
    .where(eq(schema.workspaces.id, workspace.id));
  return workspace.id;
}
