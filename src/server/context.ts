import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { effectivePlan, limitsFor } from "@/lib/pricing";
import { getSession } from "@/server/auth/session";

export const SITE_COOKIE = "gl_site";

export type Workspace = typeof schema.workspaces.$inferSelect;
export type Site = typeof schema.sites.$inferSelect;

/**
 * Everything a signed-in page needs: the user, their workspace, its sites and the
 * site they're working on. Memoized per request. Every data query in the app is
 * scoped through this, so people only ever see their own workspace's data.
 */
export const getContext = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  const user = session.user;

  const [membership] = await db()
    .select({ workspace: schema.workspaces, role: schema.workspaceMembers.role })
    .from(schema.workspaceMembers)
    .innerJoin(schema.workspaces, eq(schema.workspaces.id, schema.workspaceMembers.workspaceId))
    .where(eq(schema.workspaceMembers.userId, user.id))
    .orderBy(asc(schema.workspaceMembers.createdAt))
    .limit(1);
  if (!membership) return { user, workspace: null, role: null, sites: [] as Site[], site: null, plan: "free" as const, limits: limitsFor("free") };

  const sites = await db()
    .select()
    .from(schema.sites)
    .where(eq(schema.sites.workspaceId, membership.workspace.id))
    .orderBy(asc(schema.sites.createdAt));

  const chosen = (await cookies()).get(SITE_COOKIE)?.value;
  const site = sites.find((s) => s.id === chosen) ?? sites[0] ?? null;
  const plan = effectivePlan(membership.workspace);

  return { user, workspace: membership.workspace, role: membership.role, sites, site, plan, limits: limitsFor(plan) };
});

export type AppContext = NonNullable<Awaited<ReturnType<typeof getContext>>>;

/** Signed in with a workspace, or redirected to log in. */
export async function requireContext(next = "/app") {
  const ctx = await getContext();
  if (!ctx) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!ctx.workspace) throw new Error("Your account has no workspace. Please contact support.");
  return ctx as AppContext & { workspace: Workspace };
}

/** Same, plus a website: without one, people are sent to add it first. */
export async function requireSite(next = "/app") {
  const ctx = await requireContext(next);
  if (!ctx.site) redirect("/onboarding");
  return ctx as typeof ctx & { site: Site };
}

/** Load a site by id only if it belongs to this workspace. */
export async function ownedSite(workspaceId: string, siteId: string) {
  const [row] = await db()
    .select()
    .from(schema.sites)
    .where(and(eq(schema.sites.id, siteId), eq(schema.sites.workspaceId, workspaceId)))
    .limit(1);
  return row ?? null;
}
