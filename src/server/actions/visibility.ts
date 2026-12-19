"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireSite } from "@/server/context";
import { formObject, toActionError, UserError, type ActionState } from "./state";

const promptInput = z.object({
  text: z.string().trim().min(8, "Write the question the way a customer would ask it.").max(400),
  intent: z.enum(["buying", "comparison", "learning"]).default("buying"),
});

export async function addPrompt(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const ctx = await requireSite("/app/visibility");
    const input = promptInput.parse(formObject(form));
    const [{ n }] = await db().select({ n: count() }).from(schema.aiPrompts).where(eq(schema.aiPrompts.siteId, ctx.site.id));
    if (n >= ctx.limits.aiPrompts) throw new UserError(`Your plan tracks up to ${ctx.limits.aiPrompts} prompts per website. Remove one or upgrade.`);
    await db().insert(schema.aiPrompts).values({ siteId: ctx.site.id, text: input.text, intent: input.intent });
    revalidatePath("/app/visibility");
    return { ok: true, message: "Prompt added. Run it to see how AI assistants answer." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function togglePrompt(form: FormData) {
  const ctx = await requireSite("/app/visibility");
  await db()
    .update(schema.aiPrompts)
    .set({ active: form.get("active") === "true", updatedAt: new Date() })
    .where(and(eq(schema.aiPrompts.id, String(form.get("promptId"))), eq(schema.aiPrompts.siteId, ctx.site.id)));
  revalidatePath("/app/visibility");
}

export async function deletePrompt(form: FormData) {
  const ctx = await requireSite("/app/visibility");
  await db().delete(schema.aiPrompts).where(and(eq(schema.aiPrompts.id, String(form.get("promptId"))), eq(schema.aiPrompts.siteId, ctx.site.id)));
  revalidatePath("/app/visibility");
}
