import { z } from "zod";
import { db, schema } from "@/db";
import { slugify } from "@/lib/utils";
import { generateBrief } from "@/server/ai/content";
import { modelLabel } from "@/server/ai/anthropic";
import { ownedSite } from "@/server/context";
import { apiContext, HttpError, jsonError } from "@/server/http";
import { enforceRateLimit } from "@/server/net/rate-limit";
import { brandOf } from "@/server/services/articles";
import { logActivity } from "@/server/services/usage";

export const maxDuration = 120;

const body = z.object({
  siteId: z.string().uuid(),
  topic: z.string().trim().min(3, "Describe the topic in a few words.").max(300),
  keyword: z.string().trim().min(2, "Enter the main keyword.").max(120),
  instructions: z.string().trim().max(1500).optional(),
});

/** Plans an article with AI (title, meta, outline) and saves it as "planned". */
export async function POST(request: Request) {
  try {
    const ctx = await apiContext();
    const input = body.parse(await request.json().catch(() => ({})));
    const site = await ownedSite(ctx.workspace.id, input.siteId);
    if (!site) throw new HttpError(404, "Website not found.");
    await enforceRateLimit(`ai:${ctx.user.id}`, 20, 600);

    const brief = await generateBrief({ site: brandOf(site), topic: input.topic, keyword: input.keyword, instructions: input.instructions });
    const [article] = await db()
      .insert(schema.articles)
      .values({
        siteId: site.id,
        title: brief.title,
        slug: slugify(brief.slug || brief.title).slice(0, 75),
        primaryKeyword: input.keyword,
        secondaryKeywords: brief.secondaryKeywords,
        instructions: input.instructions || null,
        metaTitle: brief.metaTitle,
        metaDescription: brief.metaDescription,
        outline: brief.outline,
        status: "planned",
        generatedBy: modelLabel(),
      })
      .returning({ id: schema.articles.id });
    await logActivity(site.id, "article.planned", `Planned "${brief.title}"`, { articleId: article.id });
    return Response.json({ id: article.id });
  } catch (err) {
    return jsonError(err);
  }
}
