import { z } from "zod";
import { describeAiError } from "@/server/ai/anthropic";
import { UnsafeUrlError } from "@/server/audit/safe-fetch";
import { getContext } from "@/server/context";
import { RateLimitError } from "@/server/net/rate-limit";
import { LimitReachedError } from "@/server/services/usage";
import { UserError } from "@/server/actions/state";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** The signed-in workspace for an API route, or a 401. */
export async function apiContext() {
  const ctx = await getContext();
  if (!ctx) throw new HttpError(401, "Please log in again.");
  if (!ctx.workspace) throw new HttpError(403, "Your account has no workspace.");
  return ctx as typeof ctx & { workspace: NonNullable<typeof ctx.workspace> };
}

export function jsonError(err: unknown) {
  if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status });
  if (err instanceof z.ZodError) return Response.json({ error: err.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  if (err instanceof RateLimitError) return Response.json({ error: err.message }, { status: 429, headers: { "retry-after": String(err.retryAfter) } });
  if (err instanceof LimitReachedError) return Response.json({ error: err.message }, { status: 402 });
  if (err instanceof UserError || err instanceof UnsafeUrlError) return Response.json({ error: err.message }, { status: 422 });
  const ai = describeAiError(err);
  if (ai) return Response.json({ error: ai }, { status: 502 });
  console.error(err);
  return Response.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
}
