"use client";

import { useState } from "react";
import { AlertTriangle, Check, ChevronDown, CircleAlert, Info, X } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { CATEGORY_LABELS, type AuditReport, type Category, type Severity } from "@/lib/audit-report";
import { cn } from "@/lib/utils";
import { AuditExport } from "./audit-export";

const SEVERITY: Record<Severity, { label: string; tone: "danger" | "warning" | "info"; icon: typeof CircleAlert }> = {
  high: { label: "High", tone: "danger", icon: CircleAlert },
  medium: { label: "Medium", tone: "warning", icon: AlertTriangle },
  low: { label: "Low", tone: "info", icon: Info },
};

type Filter = "all" | Severity;

/** The full audit report: scores, site files, AI crawler access, issues and pages. */
export function AuditReportView({ report }: { report: AuditReport }) {
  const [filter, setFilter] = useState<Filter>("all");
  const counts = { high: 0, medium: 0, low: 0 };
  for (const f of report.findings) counts[f.severity]++;
  const shown = report.findings.filter((f) => filter === "all" || f.severity === filter);

  return (
    <div className="flex flex-col gap-8" data-testid="audit-report">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">
          Audited {new Date(report.auditedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })} ·{" "}
          {report.stats.pagesAudited} pages in {(report.stats.durationMs / 1000).toFixed(1)} s
        </p>
        <h2 className="break-all text-2xl font-extrabold tracking-tight">{report.finalUrl}</h2>
        <div className="mt-2">
          <AuditExport report={report} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ScoreCard label="Overall score" value={report.scores.overall} large />
        <ScoreCard label={CATEGORY_LABELS.technical} value={report.scores.technical} />
        <ScoreCard label={CATEGORY_LABELS.content} value={report.scores.content} />
        <ScoreCard label={CATEGORY_LABELS.ai} value={report.scores.ai} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="font-semibold">Site files</h3>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            <FileRow ok={report.siteFiles.robotsTxt} name="robots.txt" />
            <FileRow
              ok={report.siteFiles.sitemap}
              name="XML sitemap"
              note={report.siteFiles.sitemap ? `${report.siteFiles.sitemapUrls.toLocaleString("en-US")} URLs listed` : undefined}
            />
            <FileRow ok={report.siteFiles.llmsTxt} name="llms.txt (for AI assistants)" />
          </ul>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold">AI crawler access</h3>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {report.aiCrawlers.map((c) => (
              <li key={c.token} className="flex items-center justify-between gap-3">
                <span>
                  <span className="font-medium">{c.token}</span>{" "}
                  <span className="text-muted-foreground">{c.owner}</span>
                </span>
                <Badge tone={c.allowed ? "success" : "danger"}>{c.allowed ? "Allowed" : "Blocked"}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl font-bold">
            {report.findings.length} {report.findings.length === 1 ? "issue" : "issues"} found
          </h3>
          <div role="radiogroup" aria-label="Filter by severity" className="flex flex-wrap gap-1 rounded-full border bg-surface p-1">
            {(["all", "high", "medium", "low"] as const).map((f) => (
              <button
                key={f}
                role="radio"
                aria-checked={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  "rounded-full px-3 py-1 text-sm font-medium",
                  filter === f ? "bg-ink text-white" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {f === "all" ? `All ${report.findings.length}` : `${SEVERITY[f].label} ${counts[f]}`}
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">No issues at this level.</Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {shown.map((f) => (
              <FindingCard key={f.check} finding={f} />
            ))}
          </ul>
        )}
      </section>

      <details className="group rounded-lg border bg-surface">
        <summary className="flex cursor-pointer list-none items-center justify-between p-5 font-semibold">
          {report.passed.length} checks passed
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <ul className="grid gap-2 px-5 pb-5 text-sm sm:grid-cols-2">
          {report.passed.map((p) => (
            <li key={p.check} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-green-600" />
              <span>
                {p.title.replace(/^(Missing|No) /, "Has ")}{" "}
                <span className="text-muted-foreground">({CATEGORY_LABELS[p.category]})</span>
              </span>
            </li>
          ))}
        </ul>
      </details>

      <section className="flex flex-col gap-3">
        <h3 className="text-xl font-bold">Pages audited</h3>
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b text-muted-foreground">
              <tr>
                <th className="p-3 font-medium">Page</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Response</th>
                <th className="p-3 font-medium">Words</th>
                <th className="p-3 font-medium">Issues</th>
              </tr>
            </thead>
            <tbody>
              {report.pages.map((p) => (
                <tr key={p.url} className="border-b last:border-0">
                  <td className="max-w-[360px] p-3">
                    <p className="truncate font-medium">{pageLabel(p)}</p>
                    <p className="truncate text-xs text-muted-foreground">{p.url}</p>
                  </td>
                  <td className="p-3">
                    <Badge tone={p.status >= 200 && p.status < 300 ? "success" : "danger"}>{p.status || "Failed"}</Badge>
                  </td>
                  <td className="p-3">{p.status ? `${p.timeMs} ms` : "–"}</td>
                  <td className="p-3">{p.words ?? "–"}</td>
                  <td className="p-3">{p.issues}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <p className="text-xs text-muted-foreground">
          We audit up to {report.stats.maxPages} pages per run and found {report.stats.pagesDiscovered.toLocaleString("en-US")}.
          {report.stats.skippedByRobots > 0 && ` ${report.stats.skippedByRobots} pages were skipped because robots.txt asks crawlers not to visit them.`}
        </p>
      </section>
    </div>
  );
}

function pageLabel(p: AuditReport["pages"][number]) {
  if (p.title) return p.title;
  if (p.error) return p.error;
  if (p.status >= 400) return "Error page";
  if (p.finalUrl !== p.url) return `Redirects to ${p.finalUrl}`;
  return "(no title)";
}

function FindingCard({ finding }: { finding: AuditReport["findings"][number] }) {
  const sev = SEVERITY[finding.severity];
  const Icon = sev.icon;
  const visible = finding.affected.slice(0, 10);
  return (
    <li>
      <details className="group rounded-lg border bg-surface">
        <summary className="flex cursor-pointer list-none items-start gap-3 p-4">
          <Icon
            className={cn(
              "mt-0.5 size-5 shrink-0",
              finding.severity === "high" ? "text-red-600" : finding.severity === "medium" ? "text-amber-600" : "text-blue-600",
            )}
          />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{finding.title}</span>
              <Badge tone={sev.tone}>{sev.label}</Badge>
              <Badge>{CATEGORY_LABELS[finding.category as Category]}</Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {finding.siteWide ? "Affects the whole site" : `${finding.affected.length} ${finding.affected.length === 1 ? "page" : "pages"}`}
            </p>
          </div>
          <ChevronDown className="mt-1 size-4 shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t px-4 py-3 text-sm">
          <p>
            <span className="font-semibold">How to fix: </span>
            {finding.fix}
          </p>
          <ul className="mt-3 flex flex-col gap-1.5">
            {visible.map((a, i) => (
              <li key={`${a.url}-${i}`} className="break-all text-muted-foreground">
                {a.url}
                {a.detail && <span className="text-foreground"> · {a.detail}</span>}
              </li>
            ))}
          </ul>
          {finding.affected.length > visible.length && (
            <p className="mt-2 text-muted-foreground">and {finding.affected.length - visible.length} more</p>
          )}
        </div>
      </details>
    </li>
  );
}

function ScoreCard({ label, value, large = false }: { label: string; value: number; large?: boolean }) {
  const color = value >= 80 ? "#16a34a" : value >= 50 ? "#d97706" : "#dc2626";
  const r = 28;
  const c = 2 * Math.PI * r;
  return (
    <Card className={cn("flex items-center gap-4 p-5", large && "bg-ink text-white")}>
      <svg viewBox="0 0 64 64" className="size-16 shrink-0 -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className={large ? "stroke-white/15" : "stroke-surface-muted"} />
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" stroke={color} strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} />
      </svg>
      <div>
        <p className={cn("text-sm", large ? "text-white/70" : "text-muted-foreground")}>{label}</p>
        <p className="text-3xl font-extrabold" data-testid={`score-${label}`}>
          {value}
          <span className={cn("text-base font-medium", large ? "text-white/60" : "text-muted-foreground")}>/100</span>
        </p>
      </div>
    </Card>
  );
}

function FileRow({ ok, name, note }: { ok: boolean; name: string; note?: string }) {
  return (
    <li className="flex items-center gap-2">
      {ok ? <Check className="size-4 text-green-600" /> : <X className="size-4 text-red-600" />}
      <span className="font-medium">{name}</span>
      <span className="text-muted-foreground">{ok ? (note ?? "Found") : "Not found"}</span>
    </li>
  );
}
