"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { classifyIntent, type Intent } from "@/lib/intent";
import { describeAiError } from "@/server/ai/anthropic";
import { services } from "@/server/config";
import { requireSite } from "@/server/context";
import { aiKeywordIdeas } from "@/server/keywords/ai-ideas";
import { keywordIdeas, keywordOverview } from "@/server/keywords/dataforseo";
import { enforceRateLimit } from "@/server/net/rate-limit";
import { brandOf } from "@/server/services/articles";
import { assertWithinLimit, recordUsage } from "@/server/services/usage";
import { formObject, toActionError, UserError, type ActionState } from "./state";

export type KeywordIdea = {
  phrase: string;
  intent: Intent;
  intentSource: "dataforseo" | "rules" | "ai";
  volume: number | null;
  difficulty: number | null;
  cpc: number | null;
  source: "dataforseo" | "ai";
  note?: string;
};

const researchInput = z.object({ seed: z.string().trim().min(2, "Enter a seed keyword.").max(120), source: z.enum(["dataforseo", "ai"]) });

export async function researchKeywords(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const ctx = await requireSite("/app/keywords");
    const { seed, source } = researchInput.parse(formObject(form));
    const cfg = services();
    if (source === "dataforseo" && !cfg.dataforseo) throw new UserError("DataForSEO isn't connected, so there's no search volume data. Try AI ideas instead.");
    if (source === "ai" && !cfg.anthropic) throw new UserError("AI ideas need ANTHROPIC_API_KEY.");
    await assertWithinLimit(ctx.workspace.id, ctx.limits, "keywords.research");
    await enforceRateLimit(`kw:${ctx.user.id}`, 15, 600);

    let ideas: KeywordIdea[];
    try {
      if (source === "dataforseo") {
        const rows = await keywordIdeas(seed, { country: ctx.site.country, language: ctx.site.language });
        ideas = rows.map((r) => ({ ...r, intent: r.intent ?? classifyIntent(r.phrase), intentSource: r.intent ? "dataforseo" : "rules", source: "dataforseo" }));
      } else {
        const rows = await aiKeywordIdeas(brandOf(ctx.site), seed);
        ideas = rows.map((r) => ({ phrase: r.phrase, intent: r.intent, intentSource: "ai", volume: null, difficulty: null, cpc: null, source: "ai", note: r.why }));
      }
    } catch (err) {
      const ai = describeAiError(err);
      throw new UserError(ai ?? (err as Error).message);
    }
    await recordUsage(ctx.workspace.id, "keywords.research");
    return { ok: true, data: { seed, source, ideas } };
  } catch (err) {
    return toActionError(err);
  }
}

const saveInput = z.array(
  z.object({
    phrase: z.string().trim().min(1).max(120),
    intent: z.enum(["informational", "commercial", "transactional", "navigational"]),
    intentSource: z.enum(["dataforseo", "rules", "ai"]),
    volume: z.number().int().nullable(),
    difficulty: z.number().int().nullable(),
    cpc: z.number().nullable(),
    source: z.enum(["dataforseo", "ai", "manual"]),
  }),
).max(200);

async function assertCapacity(workspaceSiteId: string, limit: number, adding: number) {
  const [{ n }] = await db().select({ n: count() }).from(schema.keywords).where(eq(schema.keywords.siteId, workspaceSiteId));
  if (n + adding > limit) throw new UserError(`Your plan saves up to ${limit} keywords per website (${n} saved). Remove some or upgrade.`);
}

export async function saveKeywords(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const ctx = await requireSite("/app/keywords");
    const items = saveInput.parse(JSON.parse(String(form.get("items") ?? "[]")));
    const cluster = z.string().trim().max(60).optional().parse(form.get("cluster") || undefined);
    if (items.length === 0) throw new UserError("Select at least one keyword.");
    const existing = await db().select({ phrase: schema.keywords.phrase }).from(schema.keywords).where(and(eq(schema.keywords.siteId, ctx.site.id), inArray(schema.keywords.phrase, items.map((i) => i.phrase.toLowerCase()))));
    const fresh = items.filter((i) => !existing.some((e) => e.phrase === i.phrase.toLowerCase()));
    await assertCapacity(ctx.site.id, ctx.limits.trackedKeywords, fresh.length);
    if (fresh.length)
      await db()
        .insert(schema.keywords)
        .values(
          fresh.map((i) => ({
            siteId: ctx.site.id,
            phrase: i.phrase.toLowerCase(),
            intent: i.intent,
            intentSource: i.intentSource === "ai" ? "ai" : i.intentSource,
            volume: i.volume,
            difficulty: i.difficulty,
            cpc: i.cpc,
            source: i.source,
            metricsSource: i.source === "dataforseo" ? "dataforseo" : null,
            metricsUpdatedAt: i.source === "dataforseo" ? new Date() : null,
            cluster: cluster || null,
          })),
        )
        .onConflictDoNothing();
    revalidatePath("/app/keywords");
    return { ok: true, message: `Saved ${fresh.length} keyword${fresh.length === 1 ? "" : "s"}${items.length - fresh.length ? ` (${items.length - fresh.length} already saved)` : ""}.` };
  } catch (err) {
    return toActionError(err);
  }
}

const manualInput = z.object({ phrases: z.string().trim().min(2, "Enter at least one keyword.").max(5000), cluster: z.string().trim().max(60).optional() });

export async function addKeywordsManually(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const ctx = await requireSite("/app/keywords");
    const { phrases, cluster } = manualInput.parse(formObject(form));
    const list = [...new Set(phrases.split(/[\n,]/).map((p) => p.trim().toLowerCase()).filter((p) => p.length > 1 && p.length <= 120))].slice(0, 200);
    if (!list.length) throw new UserError("Enter at least one keyword.");
    await assertCapacity(ctx.site.id, ctx.limits.trackedKeywords, list.length);
    await db()
      .insert(schema.keywords)
      .values(list.map((phrase) => ({ siteId: ctx.site.id, phrase, intent: classifyIntent(phrase), intentSource: "rules", source: "manual", cluster: cluster || null })))
      .onConflictDoNothing();
    revalidatePath("/app/keywords");
    return { ok: true, message: `Added ${list.length} keyword${list.length === 1 ? "" : "s"}.` };
  } catch (err) {
    return toActionError(err);
  }
}

export async function refreshKeywordMetrics(): Promise<ActionState> {
  try {
    const ctx = await requireSite("/app/keywords");
    if (!services().dataforseo) throw new UserError("Connect DataForSEO to fetch search volume and difficulty.");
    const rows = await db().select().from(schema.keywords).where(eq(schema.keywords.siteId, ctx.site.id));
    if (!rows.length) throw new UserError("Save some keywords first.");
    await assertWithinLimit(ctx.workspace.id, ctx.limits, "keywords.research");
    await enforceRateLimit(`kw:${ctx.user.id}`, 15, 600);
    let metrics;
    try {
      metrics = await keywordOverview(rows.map((r) => r.phrase), { country: ctx.site.country, language: ctx.site.language });
    } catch (err) {
      throw new UserError((err as Error).message);
    }
    const now = new Date();
    let updated = 0;
    for (const m of metrics) {
      const row = rows.find((r) => r.phrase === m.phrase.toLowerCase());
      if (!row) continue;
      updated++;
      await db()
        .update(schema.keywords)
        .set({ volume: m.volume, difficulty: m.difficulty, cpc: m.cpc, metricsSource: "dataforseo", metricsUpdatedAt: now, ...(m.intent ? { intent: m.intent, intentSource: "dataforseo" } : {}), updatedAt: now })
        .where(eq(schema.keywords.id, row.id));
    }
    await recordUsage(ctx.workspace.id, "keywords.research");
    revalidatePath("/app/keywords");
    return { ok: true, message: `Updated metrics for ${updated} of ${rows.length} keywords. DataForSEO had no data for the rest.` };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateKeyword(form: FormData) {
  const ctx = await requireSite("/app/keywords");
  const id = String(form.get("keywordId"));
  const patch: Partial<typeof schema.keywords.$inferInsert> = { updatedAt: new Date() };
  if (form.has("tracked")) patch.tracked = form.get("tracked") === "true";
  if (form.has("cluster")) patch.cluster = String(form.get("cluster")).trim().slice(0, 60) || null;
  await db().update(schema.keywords).set(patch).where(and(eq(schema.keywords.id, id), eq(schema.keywords.siteId, ctx.site.id)));
  revalidatePath("/app/keywords");
}

export async function deleteKeyword(form: FormData) {
  const ctx = await requireSite("/app/keywords");
  await db().delete(schema.keywords).where(and(eq(schema.keywords.id, String(form.get("keywordId"))), eq(schema.keywords.siteId, ctx.site.id)));
  revalidatePath("/app/keywords");
}
