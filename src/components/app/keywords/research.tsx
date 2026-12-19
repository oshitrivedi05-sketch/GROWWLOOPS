"use client";

import { useActionState, useState } from "react";
import { Alert, Badge, Button, Input, NotConfigured } from "@/components/ui";
import { Field, Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { INTENT_LABELS } from "@/lib/intent";
import { researchKeywords, saveKeywords, type KeywordIdea } from "@/server/actions/keywords";

const fmt = (n: number | null, digits = 0) => (n === null ? "—" : n.toLocaleString("en", { maximumFractionDigits: digits }));

export function KeywordResearch({ dataforseo, ai }: { dataforseo: boolean; ai: boolean }) {
  const [state, action] = useActionState(researchKeywords, {});
  const [saveState, saveAction] = useActionState(saveKeywords, {});
  const result = state.ok ? (state.data as { seed: string; source: "dataforseo" | "ai"; ideas: KeywordIdea[] }) : null;
  // Selection belongs to one set of results; a new search starts empty.
  const [selection, setSelection] = useState<{ of: unknown; set: Set<string> }>({ of: null, set: new Set() });
  const selected = selection.of === state ? selection.set : new Set<string>();
  const setSelected = (next: Set<string> | ((s: Set<string>) => Set<string>)) =>
    setSelection({ of: state, set: typeof next === "function" ? next(selected) : next });

  if (!dataforseo && !ai)
    return (
      <div className="flex flex-col gap-3">
        <NotConfigured service="Keyword data (DataForSEO)" env={["DATAFORSEO_LOGIN", "DATAFORSEO_PASSWORD"]}>Search volume and difficulty come from DataForSEO. Research turns on once the site owner adds</NotConfigured>
        <NotConfigured service="AI keyword ideas (Anthropic)" env={["ANTHROPIC_API_KEY"]} />
        <p className="text-sm text-muted-foreground">You can still add keywords by hand below. GrowLoop labels their search intent from the wording.</p>
      </div>
    );

  const toggle = (p: string) => setSelected((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n; });
  const chosen = result?.ideas.filter((i) => selected.has(i.phrase)) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field label="Seed keyword" htmlFor="seed" className="flex-1">
          <Input id="seed" name="seed" placeholder="cold brew coffee" maxLength={120} />
        </Field>
        <Field label="Source" htmlFor="source" className="sm:w-64">
          <Select id="source" name="source" defaultValue={dataforseo ? "dataforseo" : "ai"}>
            {dataforseo && <option value="dataforseo">DataForSEO (real search data)</option>}
            {ai && <option value="ai">AI ideas (no search data)</option>}
          </Select>
        </Field>
        <SubmitButton pendingText="Researching…">Find keywords</SubmitButton>
      </form>
      {state.error && <Alert tone="danger">{state.error}</Alert>}
      {result && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {result.ideas.length} ideas for &ldquo;{result.seed}&rdquo;.{" "}
            {result.source === "ai" ? "AI suggestions: volume and difficulty aren't available, so they show as —." : "Volume is monthly Google searches; difficulty is DataForSEO's 0-100 score."}
          </p>
          {result.ideas.length > 0 && (
            <div className="relative relative overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-surface-muted/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="w-10 px-3 py-2"><input type="checkbox" aria-label="Select all" checked={selected.size === result.ideas.length} onChange={(e) => setSelected(e.target.checked ? new Set(result.ideas.map((i) => i.phrase)) : new Set())} /></th>
                    <th className="px-3 py-2">Keyword</th>
                    <th className="px-3 py-2">Intent</th>
                    <th className="px-3 py-2 text-right">Volume</th>
                    <th className="px-3 py-2 text-right">Difficulty</th>
                    <th className="px-3 py-2 text-right">CPC</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {result.ideas.map((i) => (
                    <tr key={i.phrase}>
                      <td className="px-3 py-2"><input type="checkbox" aria-label={`Select ${i.phrase}`} checked={selected.has(i.phrase)} onChange={() => toggle(i.phrase)} /></td>
                      <td className="px-3 py-2"><span className="font-medium">{i.phrase}</span>{i.note && <span className="block text-xs text-muted-foreground">{i.note}</span>}</td>
                      <td className="px-3 py-2"><Badge>{INTENT_LABELS[i.intent]}</Badge></td>
                      <td className="px-3 py-2 text-right tabular-nums">{fmt(i.volume)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{fmt(i.difficulty)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{i.cpc === null ? "—" : `$${i.cpc.toFixed(2)}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <form action={saveAction} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <input type="hidden" name="items" value={JSON.stringify(chosen)} />
            <Field label="Group (optional)" htmlFor="save-cluster" className="sm:w-64">
              <Input id="save-cluster" name="cluster" placeholder={result.seed} maxLength={60} />
            </Field>
            <Button type="submit" disabled={chosen.length === 0}>Save {chosen.length || ""} selected</Button>
          </form>
          {saveState.error && <Alert tone="danger">{saveState.error}</Alert>}
          {saveState.ok && <Alert tone="success">{saveState.message}</Alert>}
        </div>
      )}
    </div>
  );
}
