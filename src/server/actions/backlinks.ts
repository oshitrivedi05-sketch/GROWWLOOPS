"use server";

import { revalidatePath } from "next/cache";
import { and, asc, eq, isNull, lt, or } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { domainOf } from "@/lib/url";
import { checkBacklink } from "@/server/backlinks/check";
import { requireSite } from "@/server/context";
import { enforceRateLimit } from "@/server/net/rate-limit";
import { logActivity } from "@/server/services/usage";
import { formObject, toActionError, UserError, type ActionState } from "./state";

const MAX_BACKLINKS = 1000;

function httpUrl(value: string, label: string) {
  const v = value.trim();
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  } catch {
    throw new UserError(`${label} isn't a valid URL: ${v.slice(0, 80)}`);
  }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) throw new UserError(`${label} isn't a valid URL: ${v.slice(0, 80)}`);
  u.hash = "";
  return u.toString();
}

const addInput = z.object({ sourceUrl: z.string().min(4, "Enter the page that links to you.").max(2000), targetUrl: z.string().max(2000).optional(), notes: z.string().trim().max(500).optional() });

export async function addBacklinks(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const ctx = await requireSite("/app/backlinks");
    const bulk = String(form.get("bulk") ?? "").trim();
    let pairs: { sourceUrl: string; targetUrl: string; notes?: string }[];
    if (bulk) {
      pairs = bulk
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !/^source/i.test(l))
        .slice(0, 500)
        .map((line) => {
          const [src, tgt] = line.split(/[,\t]/).map((s) => s.trim().replace(/^"|"$/g, ""));
          return { sourceUrl: httpUrl(src, "Linking page"), targetUrl: httpUrl(tgt || ctx.site.url, "Your page") };
        });
    } else {
      const input = addInput.parse(formObject(form));
      pairs = [{ sourceUrl: httpUrl(input.sourceUrl, "Linking page"), targetUrl: httpUrl(input.targetUrl || ctx.site.url, "Your page"), notes: input.notes }];
    }
    if (!pairs.length) throw new UserError("Nothing to add.");
    const existing = await db().$count(schema.backlinks, eq(schema.backlinks.siteId, ctx.site.id));
    if (existing + pairs.length > MAX_BACKLINKS) throw new UserError(`You can track up to ${MAX_BACKLINKS} backlinks per website.`);
    const inserted = await db()
      .insert(schema.backlinks)
      .values(pairs.map((p) => ({ siteId: ctx.site.id, sourceUrl: p.sourceUrl, sourceDomain: domainOf(p.sourceUrl), targetUrl: p.targetUrl, notes: p.notes || null, status: "active" as const, lastCheckedAt: null })))
      .onConflictDoNothing()
      .returning({ id: schema.backlinks.id });
    revalidatePath("/app/backlinks");
    return { ok: true, message: `Added ${inserted.length} backlink${inserted.length === 1 ? "" : "s"}${pairs.length - inserted.length ? ` (${pairs.length - inserted.length} were already tracked)` : ""}. Run a check to confirm they're live.` };
  } catch (err) {
    return toActionError(err);
  }
}

/** Visits up to 25 linking pages (unchecked first, then the oldest checks). */
export async function checkBacklinks(): Promise<ActionState> {
  try {
    const ctx = await requireSite("/app/backlinks");
    await enforceRateLimit(`backlinks:${ctx.workspace.id}`, 6, 600);
    const staleBefore = new Date(Date.now() - 60 * 60 * 1000);
    const batch = await db()
      .select()
      .from(schema.backlinks)
      .where(and(eq(schema.backlinks.siteId, ctx.site.id), or(isNull(schema.backlinks.lastCheckedAt), lt(schema.backlinks.lastCheckedAt, staleBefore))))
      .orderBy(asc(schema.backlinks.lastCheckedAt))
      .limit(25);
    if (!batch.length) return { ok: true, message: "Every backlink was checked within the last hour." };

    const results: { id: string; status: string }[] = [];
    const queue = [...batch];
    await Promise.all(
      Array.from({ length: 5 }, async () => {
        for (let link = queue.shift(); link; link = queue.shift()) {
          const r = await checkBacklink(link.sourceUrl, link.targetUrl);
          const now = new Date();
          await db()
            .update(schema.backlinks)
            .set({ status: r.status === "unverified" ? link.status : r.status, lastHttpStatus: r.httpStatus, checkDetail: r.detail, anchor: r.anchor ?? link.anchor, nofollow: r.status === "active" ? r.nofollow : link.nofollow, lastCheckedAt: now, lastSeenAt: r.status === "active" ? now : link.lastSeenAt })
            .where(eq(schema.backlinks.id, link.id));
          results.push({ id: link.id, status: r.status });
          if (link.lastCheckedAt && link.status === "active" && (r.status === "lost" || r.status === "broken"))
            await logActivity(ctx.site.id, "backlink.lost", `Lost a backlink from ${link.sourceDomain}`, { backlinkId: link.id });
        }
      }),
    );
    revalidatePath("/app/backlinks");
    const c = (s: string) => results.filter((r) => r.status === s).length;
    return { ok: true, message: `Checked ${results.length}: ${c("active")} live, ${c("lost")} lost, ${c("broken")} unreachable${c("unverified") ? `, ${c("unverified")} couldn't be verified (the site blocks checkers)` : ""}.` };
  } catch (err) {
    return toActionError(err);
  }
}

export async function deleteBacklink(form: FormData) {
  const ctx = await requireSite("/app/backlinks");
  await db().delete(schema.backlinks).where(and(eq(schema.backlinks.id, String(form.get("backlinkId"))), eq(schema.backlinks.siteId, ctx.site.id)));
  revalidatePath("/app/backlinks");
}
