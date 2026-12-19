"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { ActionForm } from "@/components/app/action-form";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/lib/utils";
import type { Plan, PlanId } from "@/lib/pricing";
import { startCheckout } from "@/server/actions/billing";

type Interval = "month" | "year";

export function PlanPicker({ plans, available, current, canBuy }: { plans: Plan[]; available: Record<PlanId, Record<Interval, boolean>>; current: string; canBuy: boolean }) {
  const [interval, setInterval] = useState<Interval>("month");
  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Billing period" className="inline-flex w-fit rounded-lg border p-1 text-sm">
        {(["month", "year"] as const).map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={interval === i}
            onClick={() => setInterval(i)}
            className={cn("rounded-md px-3 py-1.5 font-medium", interval === i ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
          >
            {i === "month" ? "Monthly" : "Yearly"}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const price = interval === "month" ? plan.monthly : plan.yearly;
          const buyable = canBuy && available[plan.id][interval];
          return (
            <Card key={plan.id} className={cn(plan.highlighted && "border-foreground")}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{plan.name}</CardTitle>
                  {current === plan.id && <Badge>Current</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">{plan.blurb}</p>
                <p className="mt-2">
                  <span className="font-display text-3xl font-bold">${price}</span>
                  <span className="text-sm text-muted-foreground"> / month{interval === "year" ? ", billed yearly" : ""}</span>
                </p>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <ul className="flex flex-col gap-1.5 text-sm">
                  <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0" />{plan.limits.articlesPerMonth} AI articles a month</li>
                  <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0" />{plan.limits.sites} website{plan.limits.sites === 1 ? "" : "s"}</li>
                  <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0" />{plan.limits.trackedKeywords} tracked keywords</li>
                  <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0" />{plan.limits.aiPrompts} AI prompts, {plan.limits.promptRunsPerMonth} checks a month</li>
                  <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0" />{plan.limits.auditsPerMonth} site audits a month</li>
                </ul>
                {buyable ? (
                  <ActionForm action={startCheckout}>
                    <input type="hidden" name="plan" value={plan.id} />
                    <input type="hidden" name="interval" value={interval} />
                    <SubmitButton className="w-full" pendingText="Opening checkout…" variant={plan.highlighted ? "primary" : "outline"}>
                      Choose {plan.name}
                    </SubmitButton>
                  </ActionForm>
                ) : (
                  <p className="text-xs text-muted-foreground">{canBuy ? "Not available for purchase yet." : "Purchasing is unavailable right now."}</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
