/** Single source of truth for plans: the pricing page, usage limits and billing all read this. */
export type PlanId = "starter" | "growth" | "agency";
/** Every plan a workspace can be on, including the free tier and the trial. */
export type WorkspacePlan = "free" | "trial" | PlanId;

export type Plan = {
  id: PlanId;
  name: string;
  blurb: string;
  monthly: number; // USD per month, billed monthly
  yearly: number; // USD per month, billed yearly
  highlighted?: boolean;
  limits: PlanLimits;
  features: string[];
};

export type PlanLimits = {
  sites: number | "unlimited";
  articlesPerMonth: number;
  trackedKeywords: number;
  aiPrompts: number;
  auditPages: number;
  seats: number | "unlimited";
  /** Saved site audits per calendar month. */
  auditsPerMonth: number;
  /** AI visibility runs (one prompt on one assistant) per calendar month. */
  promptRunsPerMonth: number;
  /** Keyword research lookups per calendar month. */
  keywordLookupsPerMonth: number;
};

export const plans: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    blurb: "For a single site getting serious about search.",
    monthly: 49,
    yearly: 39,
    limits: { sites: 1, articlesPerMonth: 15, trackedKeywords: 100, aiPrompts: 10, auditPages: 50, seats: 1, auditsPerMonth: 30, promptRunsPerMonth: 200, keywordLookupsPerMonth: 100 },
    features: [
      "15 AI articles a month",
      "100 tracked keywords",
      "10 AI prompts, 200 AI answer checks a month",
      "30 site audits a month",
      "Backlink monitoring",
      "Publish to WordPress or any CMS by webhook",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    blurb: "For teams that publish often and track AI answers closely.",
    monthly: 129,
    yearly: 99,
    highlighted: true,
    limits: { sites: 3, articlesPerMonth: 45, trackedKeywords: 500, aiPrompts: 50, auditPages: 500, seats: 5, auditsPerMonth: 100, promptRunsPerMonth: 1000, keywordLookupsPerMonth: 500 },
    features: [
      "45 AI articles a month",
      "3 websites",
      "500 tracked keywords",
      "50 AI prompts across ChatGPT, Claude and Perplexity",
      "100 site audits a month",
      "Backlink monitoring",
      "Publish to WordPress or any CMS by webhook",
    ],
  },
  {
    id: "agency",
    name: "Agency",
    blurb: "For agencies and multi-brand teams.",
    monthly: 349,
    yearly: 279,
    limits: { sites: 15, articlesPerMonth: 150, trackedKeywords: 2000, aiPrompts: 200, auditPages: 5000, seats: "unlimited", auditsPerMonth: 500, promptRunsPerMonth: 4000, keywordLookupsPerMonth: 2000 },
    features: [
      "150 AI articles a month",
      "15 websites",
      "2,000 tracked keywords",
      "200 AI prompts",
      "500 site audits a month",
      "Exportable audit reports (CSV, JSON, PDF)",
    ],
  },
];

export const TRIAL_DAYS = 7;

/** After the trial, or after a subscription ends, a workspace drops to this. */
export const FREE_LIMITS: PlanLimits = {
  sites: 1,
  articlesPerMonth: 2,
  trackedKeywords: 25,
  aiPrompts: 3,
  auditPages: 25,
  seats: 1,
  auditsPerMonth: 5,
  promptRunsPerMonth: 20,
  keywordLookupsPerMonth: 10,
};

/** The trial gets Starter limits for TRIAL_DAYS. */
export const TRIAL_LIMITS: PlanLimits = { ...plans[0].limits, articlesPerMonth: 5 };

export const PLAN_NAMES: Record<WorkspacePlan, string> = {
  free: "Free",
  trial: "Free trial",
  starter: "Starter",
  growth: "Growth",
  agency: "Agency",
};

type PlanState = { plan: WorkspacePlan; trialEndsAt: Date | null; subscriptionStatus?: string | null };

/** The plan that applies right now: an expired trial or a lapsed subscription counts as Free. */
export function effectivePlan(w: PlanState, now: Date = new Date()): WorkspacePlan {
  if (w.plan === "trial") return w.trialEndsAt && w.trialEndsAt > now ? "trial" : "free";
  if (w.plan === "free") return "free";
  const status = w.subscriptionStatus ?? "active";
  return status === "active" || status === "trialing" || status === "past_due" ? w.plan : "free";
}

export function limitsFor(plan: WorkspacePlan): PlanLimits {
  if (plan === "free") return FREE_LIMITS;
  if (plan === "trial") return TRIAL_LIMITS;
  return plans.find((p) => p.id === plan)!.limits;
}

export function yearlySavingsPercent(plan: Plan): number {
  return Math.round((1 - plan.yearly / plan.monthly) * 100);
}
