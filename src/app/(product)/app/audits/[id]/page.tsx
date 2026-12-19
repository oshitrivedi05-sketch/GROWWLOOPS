import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { AuditReportView } from "@/components/audit/audit-report";
import { db, schema } from "@/db";
import type { AuditReport } from "@/lib/audit-report";
import { requireContext } from "@/server/context";

export const metadata: Metadata = { title: "Audit report", robots: { index: false } };

export default async function Page({ params }: PageProps<"/app/audits/[id]">) {
  const ctx = await requireContext("/app/audits");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [row] = await db()
    .select({ report: schema.audits.report })
    .from(schema.audits)
    .innerJoin(schema.sites, eq(schema.sites.id, schema.audits.siteId))
    .where(and(eq(schema.audits.id, id), eq(schema.sites.workspaceId, ctx.workspace.id)))
    .limit(1);
  if (!row?.report) notFound();
  return (
    <div>
      <Link href="/app/audits" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All audits
      </Link>
      <AuditReportView report={row.report as AuditReport} />
    </div>
  );
}
