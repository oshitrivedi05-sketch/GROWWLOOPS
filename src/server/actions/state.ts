import { z } from "zod";
import { UnsafeUrlError } from "@/server/audit/safe-fetch";
import { RateLimitError } from "@/server/net/rate-limit";
import { LimitReachedError } from "@/server/services/usage";

/** What every server action returns to its form. */
export type ActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fields?: Record<string, string>;
  data?: unknown;
  /** What the person submitted, kept after a failed submit so forms can refill their fields (set by ActionForm). */
  values?: Record<string, string>;
};

export const initialState: ActionState = {};

/** Error types whose message is written for the person, so it's safe to show. */
export class UserError extends Error {}

export function toActionError(err: unknown): ActionState {
  if (err instanceof z.ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of err.issues) fields[String(issue.path[0] ?? "form")] ??= issue.message;
    return { error: err.issues[0]?.message ?? "Please check the form.", fields };
  }
  if (err instanceof UserError || err instanceof RateLimitError || err instanceof LimitReachedError || err instanceof UnsafeUrlError)
    return { error: err.message };
  // Next's redirect() and notFound() work by throwing; let them through.
  if (err && typeof err === "object" && "digest" in err && typeof (err as { digest?: unknown }).digest === "string" && /NEXT_(REDIRECT|NOT_FOUND|HTTP_ERROR)/.test((err as { digest: string }).digest))
    throw err;
  console.error(err);
  return { error: "Something went wrong on our side. Please try again." };
}

export function formObject(form: FormData) {
  const out: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string") out[k] = v;
  return out;
}
