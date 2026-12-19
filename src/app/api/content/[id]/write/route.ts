import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { countWords, markdownToHtml } from "@/lib/markdown";
import { modelLabel } from "@/server/ai/anthropic";
import { generateArticle } from "@/server/ai/content";
import { apiContext, HttpError, jsonError } from "@/server/http";
import { enforceRateLimit } from "@/server/net/rate-limit";
import { brandOf, ownedArticle } from "@/server/services/articles";
import { assertWithinLimit, logActivity, recordUsage } from "@/server/services/usage";

export const maxDuration = 300;

const body = z.object({ targetWords: z.number().int().min(400).max(4000).default(1500) });

/** Writes the full article from its outline with AI and saves it as a draft. */
export async function POST(request: Request, { params }: RouteContext<"/api/content/[id]/write">) {
  try {
    const ctx = await apiContext();
    const { id } = await params;
    const found = await ownedArticle(ctx.workspace.id, id);
    if (!found) throw new HttpError(404, "Article not found.");
    const { article, site } = found;
    if (!article.outline?.length) throw new HttpError(422, "Add at least one section to the outline first.");
    const input = body.parse(await request.json().catch(() => ({})));
    await assertWithinLimit(ctx.workspace.id, ctx.limits, "article.generated");
    await enforceRateLimit(`ai:${ctx.user.id}`, 20, 600);

    await db().update(schema.articles).set({ status: "generating", updatedAt: new Date() }).where(eq(schema.articles.id, article.id));
    try {
      const result = await generateArticle({
        site: brandOf(site),
        title: article.title,
        keyword: article.primaryKeyword ?? article.title,
        secondaryKeywords: article.secondaryKeywords ?? [],
        outline: article.outline,
        instructions: article.instructions ?? undefined,
        targetWords: input.targetWords,
      });
      await db()
        .update(schema.articles)
        .set({
          contentMarkdown: result.text,
          contentHtml: markdownToHtml(result.text),
          wordCount: countWords(result.text),
          status: "draft",
          generatedBy: modelLabel(),
          updatedAt: new Date(),
        })
        .where(eq(schema.articles.id, article.id));
      await recordUsage(ctx.workspace.id, "article.generated");
      await logActivity(site.id, "article.written", `AI wrote "${article.title}"`, { articleId: article.id });
      return Response.json({ ok: true, truncated: result.truncated });
    } catch (err) {
      await db().update(schema.articles).set({ status: article.contentMarkdown ? "draft" : "failed", updatedAt: new Date() }).where(eq(schema.articles.id, article.id));
      throw err;
    }
  } catch (err) {
    return jsonError(err);
  }
}
