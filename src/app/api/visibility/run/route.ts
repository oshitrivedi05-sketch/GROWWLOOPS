import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { analyzeMentions } from "@/lib/mentions";
import { domainOf } from "@/lib/url";
import { describeAiError } from "@/server/ai/anthropic";
import { apiContext, HttpError, jsonError } from "@/server/http";
import { enforceRateLimit } from "@/server/net/rate-limit";
import { assertWithinLimit, logActivity, recordUsage } from "@/server/services/usage";
import { askProvider, availableProviders, type ProviderId } from "@/server/visibility/providers";

export const maxDuration = 300;

const body = z.object({ promptId: z.string().uuid() });

/** Asks every connected AI assistant one tracked prompt and stores what each said. */
export async function POST(request: Request) {
  try {
    const ctx = await apiContext();
    const { promptId } = body.parse(await request.json().catch(() => ({})));
    const [row] = await db()
      .select({ prompt: schema.aiPrompts, site: schema.sites })
      .from(schema.aiPrompts)
      .innerJoin(schema.sites, eq(schema.sites.id, schema.aiPrompts.siteId))
      .where(and(eq(schema.aiPrompts.id, promptId), eq(schema.sites.workspaceId, ctx.workspace.id)))
      .limit(1);
    if (!row) throw new HttpError(404, "Prompt not found.");
    const providers = availableProviders();
    if (!providers.length) throw new HttpError(422, "No AI assistant is connected yet. Add ANTHROPIC_API_KEY, OPENAI_API_KEY or PERPLEXITY_API_KEY.");
    await assertWithinLimit(ctx.workspace.id, ctx.limits, "prompt.run", providers.length);
    await enforceRateLimit(`visibility:${ctx.workspace.id}`, 30, 600);

    const competitors = await db().select().from(schema.competitors).where(eq(schema.competitors.siteId, row.site.id));
    const brand = { name: row.site.name, domain: domainOf(row.site.url) };
    const rivals = competitors.map((c) => ({ name: c.name || c.domain.split(".")[0], domain: c.domain }));

    const results = await Promise.all(
      providers.map(async (provider: ProviderId) => {
        try {
          const answer = await askProvider(provider, row.prompt.text, row.site.country);
          if (!answer.text) throw new Error("Empty answer");
          const analysis = analyzeMentions(answer.text, brand, rivals, answer.citations);
          await db().insert(schema.aiPromptRuns).values({
            promptId: row.prompt.id,
            model: provider,
            providerModel: answer.model,
            response: answer.text.slice(0, 20_000),
            brandMentioned: analysis.brandMentioned,
            sentiment: null,
            brands: analysis.brands,
            citations: analysis.citations.slice(0, 30),
          });
          return { provider, ok: true, mentioned: analysis.brandMentioned, position: analysis.position };
        } catch (err) {
          return { provider, ok: false, error: describeAiError(err) ?? (err as Error).message };
        }
      }),
    );
    const succeeded = results.filter((r) => r.ok).length;
    if (succeeded) {
      await recordUsage(ctx.workspace.id, "prompt.run", succeeded);
      const mentioned = results.filter((r) => r.ok && r.mentioned).length;
      await logActivity(row.site.id, "visibility.run", `AI visibility: mentioned in ${mentioned} of ${succeeded} answers for "${row.prompt.text.slice(0, 60)}"`);
    }
    return Response.json({ results });
  } catch (err) {
    return jsonError(err);
  }
}
