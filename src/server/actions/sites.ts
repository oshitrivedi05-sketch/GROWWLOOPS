"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { domainOf, normalizeUrl } from "@/lib/url";
import { ownedSite, requireContext, SITE_COOKIE } from "@/server/context";
import { logActivity } from "@/server/services/usage";
import { formObject, toActionError, UserError, type ActionState } from "./state";

const siteInput = z.object({
  url: z.string().trim().min(1, "Enter your website address.").max(300),
  name: z.string().trim().max(80).optional(),
  language: z.string().trim().min(2).max(8).default("en"),
  country: z.string().trim().max(2).optional(),
  summary: z.string().trim().max(1000).optional(),
  audience: z.string().trim().max(500).optional(),
});

function parseSite(form: FormData) {
  const input = siteInput.parse(formObject(form));
  const url = normalizeUrl(input.url);
  if (!url) throw new UserError("That doesn't look like a website address. Try something like yourbusiness.com.");
  return { ...input, url, name: input.name || domainOf(url) };
}

export async function createSite(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const ctx = await requireContext("/app/sites");
    const limit = ctx.limits.sites;
    if (limit !== "unlimited" && ctx.sites.length >= limit)
      throw new UserError(`Your plan includes ${limit} website${limit === 1 ? "" : "s"}. Upgrade on the Billing page to add more.`);
    const input = parseSite(form);
    if (ctx.sites.some((s) => s.url === input.url)) throw new UserError("You've already added this website.");
    const [created] = await db()
      .insert(schema.sites)
      .values({
        workspaceId: ctx.workspace.id,
        url: input.url,
        name: input.name,
        language: input.language,
        country: input.country?.toUpperCase() || null,
        brand: { summary: input.summary || undefined, audience: input.audience || undefined },
        onboardingStep: 1,
        onboardedAt: new Date(),
      })
      .returning();
    await logActivity(created.id, "site.added", `Added ${domainOf(created.url)}`);
    (await cookies()).set(SITE_COOKIE, created.id, { path: "/", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365 });
  } catch (err) {
    return toActionError(err);
  }
  revalidatePath("/app", "layout");
  redirect(String(form.get("redirectTo") || "/app"));
}

export async function updateSite(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const ctx = await requireContext("/app/sites");
    const site = await ownedSite(ctx.workspace.id, String(form.get("siteId")));
    if (!site) throw new UserError("That website isn't in your workspace.");
    const input = parseSite(form);
    await db()
      .update(schema.sites)
      .set({
        url: input.url,
        name: input.name,
        language: input.language,
        country: input.country?.toUpperCase() || null,
        brand: { ...(site.brand ?? {}), summary: input.summary || undefined, audience: input.audience || undefined },
        updatedAt: new Date(),
      })
      .where(eq(schema.sites.id, site.id));
    revalidatePath("/app", "layout");
    return { ok: true, message: "Website saved." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function deleteSite(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const ctx = await requireContext("/app/sites");
    const site = await ownedSite(ctx.workspace.id, String(form.get("siteId")));
    if (!site) throw new UserError("That website isn't in your workspace.");
    if (String(form.get("confirm") ?? "").trim() !== domainOf(site.url))
      throw new UserError(`Type ${domainOf(site.url)} to confirm. This deletes its articles, keywords, audits and reports.`);
    await db().delete(schema.sites).where(and(eq(schema.sites.id, site.id), eq(schema.sites.workspaceId, ctx.workspace.id)));
    (await cookies()).delete(SITE_COOKIE);
  } catch (err) {
    return toActionError(err);
  }
  revalidatePath("/app", "layout");
  redirect("/app/sites");
}

export async function switchSite(form: FormData) {
  const ctx = await requireContext("/app");
  const site = await ownedSite(ctx.workspace.id, String(form.get("siteId")));
  if (site) (await cookies()).set(SITE_COOKIE, site.id, { path: "/", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/app", "layout");
}

const competitorInput = z.object({ domain: z.string().trim().min(3).max(200), name: z.string().trim().max(80).optional() });

export async function addCompetitor(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const ctx = await requireContext("/app/sites");
    const site = await ownedSite(ctx.workspace.id, String(form.get("siteId")));
    if (!site) throw new UserError("That website isn't in your workspace.");
    const input = competitorInput.parse(formObject(form));
    const url = normalizeUrl(input.domain);
    if (!url) throw new UserError("Enter a competitor's domain, like rival.com.");
    const domain = domainOf(url);
    const existing = await db().select().from(schema.competitors).where(eq(schema.competitors.siteId, site.id));
    if (existing.some((c) => c.domain === domain)) throw new UserError("That competitor is already on the list.");
    if (existing.length >= 10) throw new UserError("You can track up to 10 competitors per website.");
    await db().insert(schema.competitors).values({ siteId: site.id, domain, name: input.name || null });
    revalidatePath("/app/sites");
    return { ok: true, message: `Added ${domain}.` };
  } catch (err) {
    return toActionError(err);
  }
}

export async function removeCompetitor(form: FormData) {
  const ctx = await requireContext("/app/sites");
  const site = await ownedSite(ctx.workspace.id, String(form.get("siteId")));
  if (!site) return;
  await db()
    .delete(schema.competitors)
    .where(and(eq(schema.competitors.id, String(form.get("competitorId"))), eq(schema.competitors.siteId, site.id)));
  revalidatePath("/app/sites");
}
