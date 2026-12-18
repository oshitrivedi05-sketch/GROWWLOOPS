"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { Badge, buttonVariants, Card } from "@/components/ui";
import { plans, yearlySavingsPercent, type Plan } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export type Billing = "monthly" | "yearly";

export function priceFor(plan: Plan, billing: Billing) {
  return billing === "yearly" ? plan.yearly : plan.monthly;
}

export function PricingTable() {
  const [billing, setBilling] = useState<Billing>("yearly");
  const maxSaving = Math.max(...plans.map(yearlySavingsPercent));

  return (
    <div>
      <div className="flex justify-center">
        <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-full border bg-surface p-1">
          {(["monthly", "yearly"] as const).map((b) => (
            <button
              key={b}
              role="radio"
              aria-checked={billing === b}
              onClick={() => setBilling(b)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
                billing === b ? "bg-ink text-white" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {b === "monthly" ? "Monthly" : "Yearly"}
              {b === "yearly" && <span className="ml-1.5 text-xs text-accent">save up to {maxSaving}%</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => (
          <Card
            key={plan.id}
            data-testid={`plan-${plan.id}`}
            className={cn("relative flex flex-col p-7", plan.highlighted && "border-primary shadow-lg ring-1 ring-primary")}
          >
            {plan.highlighted && <Badge tone="primary" className="absolute -top-3 left-7">Most popular</Badge>}
            <h3 className="text-xl font-bold">{plan.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{plan.blurb}</p>
            <p className="mt-6 flex items-end gap-1">
              <span className="font-display text-5xl font-extrabold" data-testid={`price-${plan.id}`}>
                ${priceFor(plan, billing)}
              </span>
              <span className="pb-1.5 text-sm text-muted-foreground">/month</span>
            </p>
            <p className="h-5 text-xs text-muted-foreground">
              {billing === "yearly" ? `Billed $${(plan.yearly * 12).toLocaleString("en-US")} yearly` : "Billed monthly"}
            </p>
            <Link
              href={`/signup?plan=${plan.id}&billing=${billing}`}
              className={cn(buttonVariants({ variant: plan.highlighted ? "primary" : "outline" }), "mt-6 w-full")}
            >
              Start free trial
            </Link>
            <ul className="mt-7 space-y-3 text-sm">
              {plan.features.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" /> {f}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
