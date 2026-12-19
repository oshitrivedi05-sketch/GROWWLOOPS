"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FileText, Trash2 } from "lucide-react";
import { Alert, Badge, Button } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { INTENT_LABELS, type Intent } from "@/lib/intent";
import { deleteKeyword, refreshKeywordMetrics, updateKeyword } from "@/server/actions/keywords";

type Row = { id: string; phrase: string; intent: Intent | null; intentSource: string | null; volume: number | null; difficulty: number | null; cpc: number | null; cluster: string | null; tracked: boolean; metricsSource: string | null; metricsUpdatedAt: string | null; source: string };

const sourceLabel = (s: string | null) => (s === "dataforseo" ? "DataForSEO" : s === "ai" ? "AI" : s === "rules" ? "Estimated from wording" : "—");

export function KeywordTable({ rows, dataforseo }: { rows: Row[]; dataforseo: boolean }) {
  const [state, refresh] = useActionState(refreshKeywordMetrics, {});
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">Metrics show — when no data provider has supplied them. Intent labels say where they came from.</p>
        {dataforseo && (
          <form action={refresh}><SubmitButton variant="outline" size="sm" pendingText="Fetching…">Refresh metrics</SubmitButton></form>
        )}
      </div>
      {state.error && <Alert tone="danger">{state.error}</Alert>}
      {state.ok && <Alert tone="success">{state.message}</Alert>}
      <div className="relative relative overflow-x-auto rounded-md border bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Keyword</th>
              <th className="px-3 py-2">Intent</th>
              <th className="px-3 py-2 text-right">Volume</th>
              <th className="px-3 py-2 text-right">KD</th>
              <th className="px-3 py-2 text-right">CPC</th>
              <th className="px-3 py-2">Group</th>
              <th className="px-3 py-2">Priority</th>
              <th className="px-3 py-2"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2 font-medium">{r.phrase}</td>
                <td className="px-3 py-2">
                  {r.intent ? <Badge title={`Source: ${sourceLabel(r.intentSource)}`}>{INTENT_LABELS[r.intent]}{r.intentSource === "rules" ? "*" : ""}</Badge> : "—"}
                </td>
                <td className="px-3 py-2 text-right tabular-nums" title={r.metricsSource ? `DataForSEO, ${r.metricsUpdatedAt?.slice(0, 10)}` : "No data"}>{r.volume?.toLocaleString() ?? "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.difficulty ?? "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.cpc === null ? "—" : `$${r.cpc.toFixed(2)}`}</td>
                <td className="px-3 py-2">
                  <form action={updateKeyword} className="flex gap-1">
                    <input type="hidden" name="keywordId" value={r.id} />
                    <label htmlFor={`cl-${r.id}`} className="sr-only">Group for {r.phrase}</label>
                    <input id={`cl-${r.id}`} name="cluster" defaultValue={r.cluster ?? ""} maxLength={60} className="h-8 w-28 rounded border bg-surface px-2 text-xs" onBlur={(e) => { if (e.currentTarget.value !== (r.cluster ?? "")) e.currentTarget.form?.requestSubmit(); }} />
                  </form>
                </td>
                <td className="px-3 py-2">
                  <form action={updateKeyword}>
                    <input type="hidden" name="keywordId" value={r.id} />
                    <input type="hidden" name="tracked" value={String(!r.tracked)} />
                    <Button type="submit" variant={r.tracked ? "primary" : "outline"} size="sm" aria-pressed={r.tracked}>{r.tracked ? "Priority" : "Mark"}</Button>
                  </form>
                </td>
                <td className="px-3 py-2">
                  <div className="flex justify-end gap-1">
                    <Link href={`/app/content/new?keyword=${encodeURIComponent(r.phrase)}`} className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-surface-muted" aria-label={`Write an article for ${r.phrase}`} title="Write an article">
                      <FileText className="size-4" />
                    </Link>
                    <form action={deleteKeyword}>
                      <input type="hidden" name="keywordId" value={r.id} />
                      <Button type="submit" variant="ghost" size="sm" className="h-8 w-8 p-0" aria-label={`Delete ${r.phrase}`}><Trash2 /></Button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">* Intent estimated by GrowLoop from the wording of the phrase, not from search data.</p>
    </div>
  );
}
