"use client";

import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui";
import { auditFileName, auditToCsv, auditToHtml } from "@/lib/audit-export";
import type { AuditReport } from "@/lib/audit-report";

function save(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Download the report as CSV, JSON or a printable HTML page (Print, Save as PDF). */
export function AuditExport({ report }: { report: AuditReport }) {
  return (
    <div className="flex flex-wrap gap-2" aria-label="Export report">
      <Button type="button" variant="outline" size="sm" onClick={() => save(auditFileName(report, "csv"), auditToCsv(report), "text/csv;charset=utf-8")}>
        <Download /> CSV
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => save(auditFileName(report, "json"), JSON.stringify(report, null, 2), "application/json")}>
        <Download /> JSON
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          const w = window.open("", "_blank");
          if (!w) return save(auditFileName(report, "html"), auditToHtml(report), "text/html");
          w.document.write(auditToHtml(report));
          w.document.close();
          w.focus();
          w.print();
        }}
      >
        <Printer /> Print / PDF
      </Button>
    </div>
  );
}
