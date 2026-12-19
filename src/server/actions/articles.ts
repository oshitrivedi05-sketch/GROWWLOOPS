"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { countWords, markdownToHtml } from "@/lib/markdown";
import { slugify } from "@/lib/utils";
import { requireSite } from "@/server/context";
import { enforceRateLimit } from "@/server/net/rate-limit";
import { publishArticle, PublishError } from "@/server/publishing";
import { ownedArticle } from "@/server/services/articles";
import { logActivity } from "@/server/services/usage";
import { formObject, toActionError, UserError, type ActionState } from "./state";

const outlineSchema = z.array(z.object({ heading: z.string().trim().min(1).max(200), points: z.array(z.string().trim().max(300)).max(10) })).max(20);

const articleInput = z.object({
  title: z.string().trim().min(3, "Give the article a title.").max(200),
  slug: z.string().trim().max(100).optional(),
  metaTitle: z.string().trim().max(120).optional(),
  metaDescription: z.string().trim().max(320).optional(),
  primaryKeyword: z.string().trim().max(120).optional(),
  secondaryKeywords: z.string().trim().max(1000).optional(),
  instructions: z.string().trim().max(1500).optional(),
  contentMarkdown: z.string().max(200_000).optional(),
  outline: z.string().max(20_000).optional(),
  status: z.enum(["planned", "draft", "in_review", "scheduled", "published"]),
  plannedFor: z.string().trim().optional(),
  publishedUrl: z.string().trim().max(500).optional(),
});

function parseDate(value?: string) {
  if (!value) return null;
  const d = new Date(value.length === 10 ? `${value}T09:00:00Z` : value);
  if (Number.isNaN(d.getTime())) throw new UserError("That date isn't valid.");
  return d;
}

export async function createBlankArticle(_: ActionState, form: FormData): Promise<ActionState> {
  let id: string;
  try {
    const ctx = await requireSite("/app/content");
    const title = z.string().trim().min(3, "Give the article a title.").max(200).parse(form.get("title"));
    const keyword = z.string().trim().max(120).optional().parse(form.get("keyword") || undefined);
    const [row] = await db()
      .insert(schema.articles)
      .values({ siteId: ctx.site.id, title, slug: slugify(title).slice(0, 75), primaryKeyword: keyword ?? null, status: "draft", contentMarkdown: `# ${title}\n\n` })
      .returning({ id: schema.articles.id });
    id = row.id;
  } catch (err) {
    return toActionError(err);
  }
  redirect(`/app/content/${id}`);
}

export async function saveArticle(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const ctx = await requireSite("/app/content");
    const found = await ownedArticle(ctx.workspace.id, String(form.get("articleId")));
    if (!found) throw new UserError("Article not found.");
    const input = articleInput.parse(formObject(form));
    const outline = input.outline ? outlineSchema.parse(JSON.parse(input.outline)) : found.article.outline;
    const plannedFor = parseDate(input.plannedFor);
    if (input.status === "scheduled" && !plannedFor) throw new UserError("Pick a date to schedule this article.");
    const md = input.contentMarkdown ?? found.article.contentMarkdown ?? "";
    const slug = slugify(input.slug || input.title).slice(0, 75);
    const publishedUrl = input.publishedUrl ? z.string().url("Enter the full published URL.").parse(input.publishedUrl) : found.article.publishedUrl;

    await db()
      .update(schema.articles)
      .set({
        title: input.title,
        slug,
        metaTitle: input.metaTitle || null,
        metaDescription: input.metaDescription || null,
        primaryKeyword: input.primaryKeyword || null,
        secondaryKeywords: (input.secondaryKeywords ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20),
        instructions: input.instructions || null,
        outline,
        contentMarkdown: md,
        contentHtml: markdownToHtml(md),
        wordCount: countWords(md),
        status: input.status,
        plannedFor,
        publishedUrl,
        publishedAt: input.status === "published" ? (found.article.publishedAt ?? new Date()) : found.article.publishedAt,
        updatedAt: new Date(),
      })
      .where(eq(schema.articles.id, found.article.id));
    revalidatePath(`/app/content/${found.article.id}`);
    revalidatePath("/app/content");
    revalidatePath("/app/calendar");
    return { ok: true, message: "Saved." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function deleteArticle(form: FormData) {
  const ctx = await requireSite("/app/content");
  const found = await ownedArticle(ctx.workspace.id, String(form.get("articleId")));
  if (found) await db().delete(schema.articles).where(eq(schema.articles.id, found.article.id));
  revalidatePath("/app/content");
  redirect("/app/content");
}

export async function publishArticleAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const ctx = await requireSite("/app/content");
    const found = await ownedArticle(ctx.workspace.id, String(form.get("articleId")));
    if (!found) throw new UserError("Article not found.");
    const target = z.enum(["wordpress", "webhook"]).parse(form.get("target"));
    const status = z.enum(["draft", "publish"]).optional().parse(form.get("wpStatus") || undefined);
    await enforceRateLimit(`publish:${ctx.user.id}`, 20, 600);
    try {
      const result = await publishArticle(found.article, target, status);
      const live = result.status === "publish";
      await db()
        .update(schema.articles)
        .set({
          status: live ? "published" : found.article.status === "planned" ? "draft" : found.article.status,
          publishedAt: live ? new Date() : found.article.publishedAt,
          publishedUrl: result.url ?? found.article.publishedUrl,
          externalId: result.externalId ?? found.article.externalId,
          publishTarget: target,
          publishError: null,
          updatedAt: new Date(),
        })
        .where(eq(schema.articles.id, found.article.id));
      await logActivity(found.site.id, "article.published", `${live ? "Published" : "Sent draft of"} "${found.article.title}" to ${target === "wordpress" ? "WordPress" : "your webhook"}`, { articleId: found.article.id, url: result.url });
      revalidatePath(`/app/content/${found.article.id}`);
      return { ok: true, message: live ? `Published${result.url ? `: ${result.url}` : "."}` : "Sent to WordPress as a draft." };
    } catch (err) {
      const message = err instanceof PublishError ? err.message : err instanceof Error ? err.message : "Publishing failed.";
      await db().update(schema.articles).set({ publishError: message, updatedAt: new Date() }).where(eq(schema.articles.id, found.article.id));
      revalidatePath(`/app/content/${found.article.id}`);
      return { error: message };
    }
  } catch (err) {
    return toActionError(err);
  }
}

export async function scheduleArticle(form: FormData) {
  const ctx = await requireSite("/app/calendar");
  const found = await ownedArticle(ctx.workspace.id, String(form.get("articleId")));
  if (!found) return;
  const raw = String(form.get("date") ?? "");
  const date = raw ? parseDate(raw) : null;
  await db()
    .update(schema.articles)
    .set({
      plannedFor: date,
      status: found.article.status === "published" ? "published" : date ? "scheduled" : found.article.contentMarkdown ? "draft" : "planned",
      updatedAt: new Date(),
    })
    .where(eq(schema.articles.id, found.article.id));
  revalidatePath("/app/calendar");
  revalidatePath("/app/content");
}
