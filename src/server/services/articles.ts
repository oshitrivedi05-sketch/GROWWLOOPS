import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";

/** An article, only if it belongs to one of this workspace's sites. */
export async function ownedArticle(workspaceId: string, articleId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(articleId)) return null;
  const [row] = await db()
    .select({ article: schema.articles, site: schema.sites })
    .from(schema.articles)
    .innerJoin(schema.sites, eq(schema.sites.id, schema.articles.siteId))
    .where(and(eq(schema.articles.id, articleId), eq(schema.sites.workspaceId, workspaceId)))
    .limit(1);
  return row ?? null;
}

export function brandOf(site: typeof schema.sites.$inferSelect) {
  return { name: site.name, url: site.url, language: site.language, summary: site.brand?.summary, audience: site.brand?.audience };
}
