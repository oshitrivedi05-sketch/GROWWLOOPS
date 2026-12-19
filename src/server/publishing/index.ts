import { createHmac, randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { markdownToHtml } from "@/lib/markdown";
import { normalizeUrl } from "@/lib/url";
import { decryptSecret, encryptSecret } from "@/server/crypto";
import { safeRequest } from "@/server/net/safe-request";

export const WORDPRESS = "publish:wordpress";
export const WEBHOOK = "publish:webhook";

type WordPressConfig = { siteUrl: string; username: string; defaultStatus: "draft" | "publish" };
type WebhookConfig = { url: string };

export type PublishingConfig = {
  wordpress: (WordPressConfig & { connectedAt: Date }) | null;
  webhook: (WebhookConfig & { connectedAt: Date }) | null;
};

export async function publishingConfig(siteId: string): Promise<PublishingConfig> {
  const rows = await db().select().from(schema.integrations).where(eq(schema.integrations.siteId, siteId));
  const wp = rows.find((r) => r.kind === WORDPRESS);
  const hook = rows.find((r) => r.kind === WEBHOOK);
  return {
    wordpress: wp ? { ...(wp.config as WordPressConfig), connectedAt: wp.connectedAt } : null,
    webhook: hook ? { ...(hook.config as WebhookConfig), connectedAt: hook.connectedAt } : null,
  };
}

export class PublishError extends Error {}

function wpBase(siteUrl: string) {
  const url = normalizeUrl(siteUrl);
  if (!url) throw new PublishError("Enter your WordPress site address, like blog.example.com.");
  return url.replace(/\/$/, "");
}

function basicAuth(username: string, password: string) {
  return `Basic ${Buffer.from(`${username}:${password.replace(/\s+/g, "")}`).toString("base64")}`;
}

/** Checks the credentials against WordPress before saving them. */
export async function verifyWordPress(siteUrl: string, username: string, appPassword: string) {
  const base = wpBase(siteUrl);
  const res = await safeRequest(`${base}/wp-json/wp/v2/users/me?context=edit`, {
    headers: { authorization: basicAuth(username, appPassword), accept: "application/json" },
  });
  if (res.status === 401 || res.status === 403)
    throw new PublishError("WordPress rejected that username or application password.");
  if (res.status === 404) throw new PublishError("No WordPress REST API found at that address (/wp-json). Check the URL.");
  if (res.status >= 300 && res.status < 400) throw new PublishError("That address redirects. Enter the final https address of your WordPress site.");
  if (!res.ok) throw new PublishError(`WordPress answered with an error (${res.status}).`);
  let user: { capabilities?: Record<string, boolean>; name?: string };
  try {
    user = JSON.parse(res.body);
  } catch {
    throw new PublishError("That address didn't return WordPress data.");
  }
  if (user.capabilities && !user.capabilities.publish_posts && !user.capabilities.edit_posts)
    throw new PublishError("That WordPress user isn't allowed to create posts.");
  return { base, displayName: user.name ?? username };
}

export async function saveWordPress(siteId: string, input: { siteUrl: string; username: string; appPassword: string; defaultStatus: "draft" | "publish" }) {
  const { base } = await verifyWordPress(input.siteUrl, input.username, input.appPassword);
  const config: WordPressConfig = { siteUrl: base, username: input.username, defaultStatus: input.defaultStatus };
  await db().delete(schema.integrations).where(and(eq(schema.integrations.siteId, siteId), eq(schema.integrations.kind, WORDPRESS)));
  await db().insert(schema.integrations).values({ siteId, kind: WORDPRESS, config, secret: encryptSecret(input.appPassword) });
}

/** Saves a webhook and returns its signing secret, shown once. */
export async function saveWebhook(siteId: string, rawUrl: string) {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    throw new PublishError("Enter the full webhook address, starting with https://");
  }
  if (url.protocol !== "https:") throw new PublishError("Webhooks must use https://");
  const signingSecret = `whsec_${randomBytes(24).toString("hex")}`;
  await db().delete(schema.integrations).where(and(eq(schema.integrations.siteId, siteId), eq(schema.integrations.kind, WEBHOOK)));
  await db().insert(schema.integrations).values({ siteId, kind: WEBHOOK, config: { url: url.toString() }, secret: encryptSecret(signingSecret) });
  return signingSecret;
}

export async function disconnect(siteId: string, kind: typeof WORDPRESS | typeof WEBHOOK) {
  await db().delete(schema.integrations).where(and(eq(schema.integrations.siteId, siteId), eq(schema.integrations.kind, kind)));
}

type Article = typeof schema.articles.$inferSelect;

export function articleHtml(article: Article) {
  return article.contentHtml || markdownToHtml(article.contentMarkdown ?? "");
}

export function signWebhook(secret: string, timestamp: number, body: string) {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

async function loadIntegration(siteId: string, kind: string) {
  const [row] = await db()
    .select()
    .from(schema.integrations)
    .where(and(eq(schema.integrations.siteId, siteId), eq(schema.integrations.kind, kind)))
    .limit(1);
  return row ?? null;
}

export type PublishResult = { target: "wordpress" | "webhook"; externalId: string | null; url: string | null; status: string };

export async function publishArticle(article: Article, target: "wordpress" | "webhook", statusOverride?: "draft" | "publish"): Promise<PublishResult> {
  if (!article.contentMarkdown && !article.contentHtml) throw new PublishError("This article has no content yet.");
  if (target === "wordpress") {
    const row = await loadIntegration(article.siteId, WORDPRESS);
    if (!row?.secret) throw new PublishError("Connect WordPress in Settings first.");
    const cfg = row.config as WordPressConfig;
    const status = statusOverride ?? cfg.defaultStatus;
    const endpoint = article.externalId && article.publishTarget === "wordpress"
      ? `${cfg.siteUrl}/wp-json/wp/v2/posts/${encodeURIComponent(article.externalId)}`
      : `${cfg.siteUrl}/wp-json/wp/v2/posts`;
    const res = await safeRequest(endpoint, {
      method: "POST",
      headers: { authorization: basicAuth(cfg.username, decryptSecret(row.secret)), "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ title: article.title, content: articleHtml(article), status, slug: article.slug, excerpt: article.metaDescription ?? "" }),
      timeoutMs: 30_000,
    });
    if (res.status === 401 || res.status === 403) throw new PublishError("WordPress rejected the saved credentials. Reconnect it in Settings.");
    if (!res.ok) throw new PublishError(`WordPress returned an error (${res.status}): ${res.body.slice(0, 200)}`);
    const post = JSON.parse(res.body) as { id: number; link?: string; status?: string };
    return { target, externalId: String(post.id), url: post.link ?? null, status: post.status ?? status };
  }

  const row = await loadIntegration(article.siteId, WEBHOOK);
  if (!row?.secret) throw new PublishError("Add a webhook in Settings first.");
  const cfg = row.config as WebhookConfig;
  const body = JSON.stringify({
    event: "article.published",
    article: {
      id: article.id,
      title: article.title,
      slug: article.slug,
      metaTitle: article.metaTitle,
      metaDescription: article.metaDescription,
      primaryKeyword: article.primaryKeyword,
      markdown: article.contentMarkdown,
      html: articleHtml(article),
    },
  });
  const ts = Math.floor(Date.now() / 1000);
  const res = await safeRequest(cfg.url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-growloop-timestamp": String(ts), "x-growloop-signature": `sha256=${signWebhook(decryptSecret(row.secret), ts, body)}` },
    body,
    timeoutMs: 20_000,
  });
  if (!res.ok) throw new PublishError(`Your webhook answered with an error (${res.status}).`);
  let url: string | null = null;
  try {
    const parsed = JSON.parse(res.body) as { url?: unknown };
    if (typeof parsed.url === "string" && /^https?:\/\//.test(parsed.url)) url = parsed.url;
  } catch {}
  return { target, externalId: null, url, status: "publish" };
}
