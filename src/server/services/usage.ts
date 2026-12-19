import { and, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { PlanLimits } from "@/lib/pricing";

export type UsageKind = "article.generated" | "audit.run" | "keywords.research" | "prompt.run";

const LIMIT_FOR: Record<UsageKind, keyof PlanLimits> = {
  "article.generated": "articlesPerMonth",
  "audit.run": "auditsPerMonth",
  "keywords.research": "keywordLookupsPerMonth",
  "prompt.run": "promptRunsPerMonth",
};

const LABEL: Record<UsageKind, string> = {
  "article.generated": "AI articles",
  "audit.run": "site audits",
  "keywords.research": "keyword lookups",
  "prompt.run": "AI visibility checks",
};

export function monthStart(now: Date = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export async function usedThisMonth(workspaceId: string, kind: UsageKind) {
  const [row] = await db()
    .select({ total: sql<number>`coalesce(sum(${schema.usageEvents.quantity}), 0)::int` })
    .from(schema.usageEvents)
    .where(
      and(
        eq(schema.usageEvents.workspaceId, workspaceId),
        eq(schema.usageEvents.kind, kind),
        gte(schema.usageEvents.createdAt, monthStart()),
      ),
    );
  return Number(row?.total ?? 0);
}

export async function usageSummary(workspaceId: string, limits: PlanLimits) {
  const kinds = Object.keys(LIMIT_FOR) as UsageKind[];
  const used = await Promise.all(kinds.map((k) => usedThisMonth(workspaceId, k)));
  return kinds.map((kind, i) => ({ kind, label: LABEL[kind], used: used[i], limit: limits[LIMIT_FOR[kind]] as number }));
}

export class LimitReachedError extends Error {}

/** Throws a friendly error when this month's allowance for `kind` is used up. */
export async function assertWithinLimit(workspaceId: string, limits: PlanLimits, kind: UsageKind, quantity = 1) {
  const limit = limits[LIMIT_FOR[kind]] as number;
  const used = await usedThisMonth(workspaceId, kind);
  if (used + quantity > limit)
    throw new LimitReachedError(
      `You've used ${used} of ${limit} ${LABEL[kind]} this month on your plan. Upgrade on the Billing page for more.`,
    );
}

export async function recordUsage(workspaceId: string, kind: UsageKind, quantity = 1) {
  await db().insert(schema.usageEvents).values({ workspaceId, kind, quantity });
}

export async function logActivity(siteId: string, kind: string, summary: string, data?: Record<string, unknown>) {
  await db().insert(schema.activities).values({ siteId, kind, summary, data });
}
