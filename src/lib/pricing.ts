/** Single source of truth for plans: used by the pricing page now and billing in Phase 10. */
export type PlanId = "starter" | "growth" | "agency";

export type Plan = {
  id: PlanId;
  name: string;
  blurb: string;
  monthly: number; // USD per month, billed monthly
  yearly: number; // USD per month, billed yearly
  highlighted?: boolean;
  limits: {
    sites: number | "unlimited";
    articlesPerMonth: number;
    trackedKeywords: number;
    aiPrompts: number;
    auditPages: number;
    seats: number | "unlimited";
  };
  features: string[];
};

export const plans: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    blurb: "For a single site getting serious about search.",
    monthly: 49,
    yearly: 39,
    limits: { sites: 1, articlesPerMonth: 15, trackedKeywords: 100, aiPrompts: 10, auditPages: 50, seats: 1 },
    features: [
      "15 AI articles a month",
      "100 tracked keywords",
      "10 AI prompts checked every week",
      "Weekly site audit, 50 pages",
      "Backlink monitoring",
      "Publish to WordPress, Webflow, Shopify, Ghost",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    blurb: "For teams that publish often and track AI answers closely.",
    monthly: 129,
    yearly: 99,
    highlighted: true,
    limits: { sites: 3, articlesPerMonth: 45, trackedKeywords: 500, aiPrompts: 50, auditPages: 500, seats: 5 },
    features: [
      "45 AI articles a month",
      "3 sites, 5 team seats",
      "500 tracked keywords, daily ranks",
      "50 AI prompts across 4 assistants",
      "Weekly audit, 500 pages",
      "Backlink opportunities and outreach tracker",
      "Search Console and GA4 reports",
    ],
  },
  {
    id: "agency",
    name: "Agency",
    blurb: "For agencies and multi-brand teams.",
    monthly: 349,
    yearly: 279,
    limits: { sites: 15, articlesPerMonth: 150, trackedKeywords: 2000, aiPrompts: 200, auditPages: 5000, seats: "unlimited" },
    features: [
      "150 AI articles a month",
      "15 sites, unlimited seats",
      "2,000 tracked keywords",
      "200 AI prompts",
      "Weekly audit, 5,000 pages",
      "Client-ready shareable reports",
      "Priority support",
    ],
  },
];

export const TRIAL_DAYS = 7;

export function yearlySavingsPercent(plan: Plan): number {
  return Math.round((1 - plan.yearly / plan.monthly) * 100);
}
