import type { Metadata } from "next";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, NotConfigured, PageHeader, Alert } from "@/components/ui";
import { PlanPicker } from "@/components/app/billing/plan-picker";
import { PortalButton } from "@/components/app/billing/portal-button";
import { PLAN_NAMES, plans, type PlanId } from "@/lib/pricing";
import { priceIdFor } from "@/server/billing/stripe";
import { services } from "@/server/config";
import { requireContext } from "@/server/context";
import { usageSummary } from "@/server/services/usage";

export const metadata: Metadata = { title: "Billing", robots: { index: false } };

const fmt = (d: Date) => d.toLocaleDateString("en", { dateStyle: "medium" });

export default async function Page(props: PageProps<"/app/billing">) {
  const ctx = await requireContext("/app/billing");
  const { checkout } = await props.searchParams;
  const w = ctx.workspace;
  const usage = await usageSummary(w.id, ctx.limits);
  const stripeReady = services().stripe;
  const canManage = ctx.role === "owner" || ctx.role === "admin";
  const hasSubscription = Boolean(w.stripeSubscriptionId) && ["active", "trialing", "past_due"].includes(w.subscriptionStatus ?? "");
  const available = Object.fromEntries(
    plans.map((p) => [p.id, { month: Boolean(priceIdFor(p.id, "month")), year: Boolean(priceIdFor(p.id, "year")) }]),
  ) as Record<PlanId, { month: boolean; year: boolean }>;

  let status: string;
  if (ctx.plan === "trial") status = `Free trial ends ${fmt(w.trialEndsAt!)}.`;
  else if (ctx.plan === "free") status = w.plan === "trial" ? "Your free trial has ended, so Free limits apply." : "You're on the Free plan.";
  else if (w.cancelAtPeriodEnd && w.currentPeriodEnd) status = `Cancels on ${fmt(w.currentPeriodEnd)}. You keep your plan until then.`;
  else if (w.currentPeriodEnd) status = `Renews ${w.billingInterval === "year" ? "yearly" : "monthly"} on ${fmt(w.currentPeriodEnd)}.`;
  else status = "Subscription active.";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Billing" description="Your plan, this month's usage and payment details." actions={hasSubscription && canManage && stripeReady ? <PortalButton /> : undefined} />

      {checkout === "success" && (
        <Alert tone="success" title="Thanks, checkout finished">
          Your plan updates as soon as Stripe confirms the payment, usually within a few seconds. Refresh this page if it hasn&apos;t changed yet.
        </Alert>
      )}
      {checkout === "cancelled" && <Alert tone="info">Checkout was cancelled. You haven&apos;t been charged.</Alert>}
      {w.subscriptionStatus === "past_due" && (
        <Alert tone="warning" title="Payment failed">Stripe couldn&apos;t take the last payment. Update your card under Manage subscription to keep your plan.</Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle>{PLAN_NAMES[ctx.plan]}</CardTitle>
            {w.subscriptionStatus && <Badge>{w.subscriptionStatus.replace("_", " ")}</Badge>}
          </div>
          <CardDescription>{status}</CardDescription>
        </CardHeader>
        <CardContent>
          <h3 className="mb-3 text-sm font-semibold">Usage this month</h3>
          <ul className="grid gap-4 sm:grid-cols-2">
            {usage.map((u) => {
              const pct = u.limit > 0 ? Math.min(100, Math.round((u.used / u.limit) * 100)) : 100;
              return (
                <li key={u.kind}>
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{u.label}</span>
                    <span className="text-muted-foreground">{u.used} of {u.limit}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-valuenow={u.used} aria-valuemin={0} aria-valuemax={u.limit} aria-label={u.label}>
                    <div className={pct >= 100 ? "h-full bg-danger" : "h-full bg-primary"} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            Also on your plan: {ctx.limits.sites === "unlimited" ? "unlimited" : ctx.limits.sites} website(s), {ctx.limits.trackedKeywords} tracked keywords and {ctx.limits.aiPrompts} AI prompts. Usage resets on the 1st of each month (UTC).
          </p>
        </CardContent>
      </Card>

      {!hasSubscription && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Upgrade</h2>
          {!stripeReady ? (
            <NotConfigured service="Stripe payments" env={["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_*"]}>
              Paid plans can be bought once the site owner adds
            </NotConfigured>
          ) : !canManage ? (
            <Alert tone="info">Ask your workspace owner to upgrade the plan.</Alert>
          ) : null}
          <PlanPicker plans={plans} available={available} current={ctx.plan} canBuy={stripeReady && canManage} />
        </section>
      )}
    </div>
  );
}
