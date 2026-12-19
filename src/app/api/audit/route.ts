import { z } from "zod";
import { AuditError, runAudit } from "@/server/audit";
import { createRateLimiter } from "@/server/audit/rate-limit";

export const maxDuration = 60;

const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });
const body = z.object({ url: z.string().min(1).max(2048) });

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter a website to audit." }, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  const limit = limiter(ip);
  if (!limit.ok) {
    const minutes = Math.ceil(limit.retryAfterMs / 60000);
    return Response.json(
      { error: `You've run 5 audits in the last 10 minutes. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
      { status: 429 },
    );
  }

  try {
    return Response.json(await runAudit(parsed.data.url));
  } catch (err) {
    if (err instanceof AuditError) return Response.json({ error: err.message }, { status: 422 });
    console.error("Audit failed", err);
    return Response.json({ error: "The audit failed unexpectedly. Please try again." }, { status: 500 });
  }
}
