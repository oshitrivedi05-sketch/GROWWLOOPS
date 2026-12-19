"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { services } from "@/server/config";
import { ownedSite, requireContext } from "@/server/context";
import { enforceRateLimit } from "@/server/net/rate-limit";
import { disconnect, PublishError, saveWebhook, saveWordPress, WEBHOOK, WORDPRESS } from "@/server/publishing";
import { formObject, toActionError, UserError, type ActionState } from "./state";

async function siteFor(form: FormData) {
  const ctx = await requireContext("/app/settings");
  const site = await ownedSite(ctx.workspace.id, String(form.get("siteId")));
  if (!site) throw new UserError("That website isn't in your workspace.");
  if (!services().encryption) throw new UserError("Set ENCRYPTION_KEY on the server before saving publishing credentials.");
  await enforceRateLimit(`publishing-settings:${ctx.user.id}`, 10, 600);
  return site;
}

const wpInput = z.object({
  siteUrl: z.string().trim().min(3, "Enter your WordPress address.").max(300),
  username: z.string().trim().min(1, "Enter your WordPress username.").max(100),
  appPassword: z.string().trim().min(8, "Paste the application password from WordPress.").max(200),
  defaultStatus: z.enum(["draft", "publish"]).default("draft"),
});

export async function connectWordPress(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const site = await siteFor(form);
    await saveWordPress(site.id, wpInput.parse(formObject(form)));
    revalidatePath("/app/settings");
    return { ok: true, message: "WordPress connected. We checked the credentials with your site." };
  } catch (err) {
    if (err instanceof PublishError) return { error: err.message };
    return toActionError(err);
  }
}

export async function connectWebhook(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const site = await siteFor(form);
    const secret = await saveWebhook(site.id, String(form.get("url") ?? ""));
    // No revalidate here: the page would re-render and hide the one-time secret.
    return { ok: true, message: "Webhook saved. Copy the signing secret now; it won't be shown again.", data: { secret } };
  } catch (err) {
    if (err instanceof PublishError) return { error: err.message };
    return toActionError(err);
  }
}

export async function disconnectPublishing(form: FormData) {
  const ctx = await requireContext("/app/settings");
  const site = await ownedSite(ctx.workspace.id, String(form.get("siteId")));
  const kind = String(form.get("kind"));
  if (!site || (kind !== WORDPRESS && kind !== WEBHOOK)) return;
  await disconnect(site.id, kind);
  revalidatePath("/app/settings");
}
