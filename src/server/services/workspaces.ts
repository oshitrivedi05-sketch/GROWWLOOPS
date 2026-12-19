import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { TRIAL_DAYS } from "@/lib/pricing";
import { slugify } from "@/lib/utils";

type NewUser = { id: string; name?: string | null; email: string };

const DAY_MS = 24 * 60 * 60 * 1000;

/** Pure: the values for a new user's first workspace on the free trial. */
export function trialWorkspaceValues(user: NewUser, now: Date = new Date(), suffix = randomSuffix()) {
  const firstName = (user.name?.trim() || user.email.split("@")[0]).split(/\s+/)[0];
  return {
    name: `${firstName}'s workspace`,
    slug: `${slugify(firstName) || "workspace"}-${suffix}`,
    ownerId: user.id,
    plan: "trial" as const,
    trialEndsAt: new Date(now.getTime() + TRIAL_DAYS * DAY_MS),
  };
}

function randomSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

/** Creates the workspace and the owner's membership. Called once, right after sign-up. */
export async function createTrialWorkspace(user: NewUser) {
  return db().transaction(async (tx) => {
    const [workspace] = await tx.insert(schema.workspaces).values(trialWorkspaceValues(user)).returning();
    await tx.insert(schema.workspaceMembers).values({ workspaceId: workspace.id, userId: user.id, role: "owner" });
    return workspace;
  });
}

/** The user's first workspace (the one created at sign-up), or null. */
export async function getPrimaryWorkspace(userId: string) {
  const rows = await db()
    .select({ workspace: schema.workspaces, role: schema.workspaceMembers.role })
    .from(schema.workspaceMembers)
    .innerJoin(schema.workspaces, eq(schema.workspaces.id, schema.workspaceMembers.workspaceId))
    .where(eq(schema.workspaceMembers.userId, userId))
    .orderBy(asc(schema.workspaceMembers.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

/** Whole days left on a trial, never below zero. */
export function trialDaysLeft(trialEndsAt: Date | null, now: Date = new Date()) {
  if (!trialEndsAt) return 0;
  return Math.max(0, Math.ceil((trialEndsAt.getTime() - now.getTime()) / DAY_MS));
}
