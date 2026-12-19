import { z } from "zod";
import { db, schema } from "@/db";
import { AuditError, runAudit } from "@/server/audit";
import { ownedSite } from "@/server/context";
import { apiContext, HttpError, jsonError } from "@/server/http";
import { enforceRateLimit } from "@/server/net/rate-limit";
import { assertWithinLimit, logActivity, recordUsage } from "@/server/services/usage";

export const maxDuration = 60;

const body = z.object({ siteId: z.string().uuid() });

/** Runs a full audit of one of the workspace's websites and saves the report. */
export async function POST(request: Request) {
  try {
    const ctx = await apiContext();
    const { siteId } = body.parse(await request.json().catch(() => ({})));
    const site = await ownedSite(ctx.workspace.id, siteId);
    if (!site) throw new HttpError(404, "Website not found.");
    await assertWithinLimit(ctx.workspace.id, ctx.limits, "audit.run");
    await enforceRateLimit(`audit:${ctx.workspace.id}`, 5, 600);

    const startedAt = new Date();
    try {
      const report = await runAudit(site.url);
      const [row] = await db()
        .insert(schema.audits)
        .values({
          siteId: site.id,
          url: report.finalUrl,
          report,
          score: report.scores.overall,
          technicalScore: report.scores.technical,
          llmScore: report.scores.ai,
          pagesAudited: report.stats.pagesAudited,
          crawlerFiles: { robots: report.siteFiles.robotsTxt, sitemap: report.siteFiles.sitemap, llms: report.siteFiles.llmsTxt },
          startedAt,
          finishedAt: new Date(),
        })
        .returning({ id: schema.audits.id });
      await recordUsage(ctx.workspace.id, "audit.run");
      await logActivity(site.id, "audit.finished", `Site audit scored ${report.scores.overall}/100 with ${report.findings.length} issues`, { auditId: row.id });
      return Response.json({ id: row.id });
    } catch (err) {
      if (err instanceof AuditError) throw new HttpError(422, err.message);
      throw err;
    }
  } catch (err) {
    return jsonError(err);
  }
}
