"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { resolveSiteUrl } from "@/lib/site";
import { services } from "@/server/config";
import { requireContext } from "@/server/context";
import { createCheckoutSession, createPortalSession, priceIdFor, StripeError } from "@/server/billing/stripe";
import { enforceRateLimit } from "@/server/net/rate-limit";
import { formObject, toActionError, UserError, type ActionState } from "./state";

const checkoutInput = z.object({ plan: z.enum(["starter", "growth", "agency"]), interval: z.enum(["month", "year"]) });

async function ownerContext() {
  const ctx = await requireContext("/app/billing");
  if (ctx.role !== "owner" && ctx.role !== "admin") throw new UserError("Only the workspace owner or an admin can change billing.");
  if (!services().stripe) throw new UserError("Payments aren't set up on this GrowLoop installation yet.");
  await enforceRateLimit(`billing:${ctx.user.id}`, 10, 600);
  return ctx;
}

/** Sends the owner to Stripe Checkout. The plan changes only when Stripe's webhook confirms payment. */
export async function startCheckout(_: ActionState, form: FormData): Promise<ActionState> {
  let url: string;
  try {
    const ctx = await ownerContext();
    const { plan, interval } = checkoutInput.parse(formObject(form));
    const active = ctx.workspace.stripeSubscriptionId && ["active", "trialing", "past_due"].includes(ctx.workspace.subscriptionStatus ?? "");
    if (active) throw new UserError("You already have a subscription. Use Manage subscription to change plans.");
    const priceId = priceIdFor(plan, interval);
    if (!priceId) throw new UserError("This plan isn't available for purchase yet.");
    const base = resolveSiteUrl();
    const session = await createCheckoutSession({
      priceId,
      workspaceId: ctx.workspace.id,
      customerId: ctx.workspace.stripeCustomerId,
      email: ctx.user.email,
      successUrl: `${base}/app/billing?checkout=success`,
      cancelUrl: `${base}/app/billing?checkout=cancelled`,
    });
    url = session.url;
  } catch (err) {
    if (err instanceof StripeError) return { error: err.message };
    return toActionError(err);
  }
  redirect(url);
}

/** Opens Stripe's customer portal to change plan, update a card, see invoices or cancel. */
export async function openBillingPortal(): Promise<ActionState> {
  let url: string;
  try {
    const ctx = await ownerContext();
    if (!ctx.workspace.stripeCustomerId) throw new UserError("There's no subscription to manage yet.");
    url = (await createPortalSession(ctx.workspace.stripeCustomerId, `${resolveSiteUrl()}/app/billing`)).url;
  } catch (err) {
    if (err instanceof StripeError) return { error: err.message };
    return toActionError(err);
  }
  redirect(url);
}
