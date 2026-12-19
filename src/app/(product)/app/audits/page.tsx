import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { BarChart3 } from "lucide-react";
import { RunAuditButton } from "@/components/app/audits/run-audit-button";
import { TrendChart } from "@/components/app/trend-chart";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, PageHeader } from "@/components/ui";
import { db, schema } from "@/db";
import type { AuditReport } from "@/lib/audit-report";
import { requireSite } from "@/server/context";
import { usedThisMonth } from "@/server/services/usage";

export const metadata: Metadata = { title: "Site audit", robots: { index: false } };

export default async function Page() {
  const ctx = await requireSite("/app/audits");
  const rows = await db()
    .select({ id: schema.audits.id, score: schema.audits.score, finishedAt: schema.audits.finishedAt, pages: schema.audits.pagesAudited, report: schema.audits.report })
    .from(schema.audits)
    .where(eq(schema.audits.siteId, ctx.site.id))
    .orderBy(desc(schema.audits.finishedAt))
    .limit(50);
  const used = await usedThisMonth(ctx.workspace.id, "audit.run");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Site audit"
        description={`Technical SEO, on-page content and AI-search readiness for ${ctx.site.name}. ${used} of ${ctx.limits.auditsPerMonth} audits used this month.`}
        actions={<RunAuditButton siteId={ctx.site.id} />}
      />
      {rows.length === 0 ? (
        <EmptyState icon={BarChart3} title="No audits yet">
          Run the first audit to get your score and a prioritized list of fixes. It checks up to 25 pages, robots.txt, sitemaps, llms.txt and AI crawler access.
        </EmptyState>
      ) : (
        <>
          {rows.length > 1 && (
            <Card>
              <CardHeader><CardTitle>Overall score over time</CardTitle></CardHeader>
              <CardContent>
                <TrendChart points={[...rows].reverse().map((r) => ({ label: r.finishedAt?.toLocaleDateString("en", { month: "short", day: "numeric" }) ?? "", value: r.score ?? 0 }))} max={100} suffix="" />
              </CardContent>
            </Card>
          )}
          <Card className="overflow-hidden">
            <ul className="divide-y">
              {rows.map((r) => {
                const report = r.report as AuditReport | null;
                return (
                  <li key={r.id}>
                    <Link href={`/app/audits/${r.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-surface-muted/60">
                      <div>
                        <p className="font-medium">{r.finishedAt?.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}</p>
                        <p className="text-sm text-muted-foreground">{r.pages} pages · {report?.findings.length ?? 0} issues</p>
                      </div>
                      <span className="font-display text-2xl font-bold">{r.score}<span className="text-sm text-muted-foreground">/100</span></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
