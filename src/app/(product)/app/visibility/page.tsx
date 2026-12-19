import type { Metadata } from "next";
import { desc, eq, inArray } from "drizzle-orm";
import { Check, Minus, Sparkles, Trash2, X } from "lucide-react";
import { TrendChart } from "@/components/app/trend-chart";
import { AddPromptForm, RunPrompts } from "@/components/app/visibility/visibility-client";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, NotConfigured, PageHeader } from "@/components/ui";
import { db, schema } from "@/db";
import { deletePrompt, togglePrompt } from "@/server/actions/visibility";
import { requireSite } from "@/server/context";
import { usedThisMonth } from "@/server/services/usage";
import { availableProviders, PROVIDERS, type ProviderId } from "@/server/visibility/providers";

export const metadata: Metadata = { title: "AI visibility", robots: { index: false } };

const ALL: ProviderId[] = ["claude", "chatgpt", "perplexity"];

export default async function Page() {
  const ctx = await requireSite("/app/visibility");
  const prompts = await db().select().from(schema.aiPrompts).where(eq(schema.aiPrompts.siteId, ctx.site.id)).orderBy(desc(schema.aiPrompts.createdAt));
  const runs = prompts.length
    ? await db().select().from(schema.aiPromptRuns).where(inArray(schema.aiPromptRuns.promptId, prompts.map((p) => p.id))).orderBy(desc(schema.aiPromptRuns.ranAt)).limit(2000)
    : [];
  const providers = availableProviders();
  const used = await usedThisMonth(ctx.workspace.id, "prompt.run");

  const latest = new Map<string, (typeof runs)[number]>();
  for (const r of runs) if (!latest.has(`${r.promptId}:${r.model}`)) latest.set(`${r.promptId}:${r.model}`, r);
  const latestRuns = [...latest.values()];
  const mentionRate = latestRuns.length ? Math.round((latestRuns.filter((r) => r.brandMentioned).length / latestRuns.length) * 100) : null;

  const byDay = new Map<string, { m: number; n: number }>();
  for (const r of runs) {
    const day = r.ranAt.toISOString().slice(0, 10);
    const d = byDay.get(day) ?? { m: 0, n: 0 };
    d.n++;
    if (r.brandMentioned) d.m++;
    byDay.set(day, d);
  }
  const trend = [...byDay.entries()].sort().slice(-30).map(([day, v]) => ({ label: new Date(`${day}T00:00:00Z`).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" }), value: Math.round((v.m / v.n) * 100) }));

  const voice = new Map<string, number>();
  for (const r of latestRuns) for (const b of r.brands ?? []) voice.set(b.name, (voice.get(b.name) ?? 0) + 1);
  const cited = new Map<string, number>();
  for (const r of latestRuns) for (const c of r.citations ?? []) cited.set(c.domain, (cited.get(c.domain) ?? 0) + 1);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="AI visibility"
        description={`How AI assistants answer your customers' questions, and whether they mention ${ctx.site.name}. ${used} of ${ctx.limits.promptRunsPerMonth} checks used this month.`}
        actions={prompts.some((p) => p.active) && providers.length ? <RunPrompts promptIds={prompts.filter((p) => p.active).map((p) => p.id)} /> : null}
      />

      <Card>
        <CardHeader>
          <CardTitle>Assistants</CardTitle>
          <CardDescription>Each check asks the assistant&apos;s API the question with live web search. API answers can differ from the consumer apps, and answers vary run to run, so track trends rather than single results.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          {ALL.map((p) => (
            <div key={p} className="rounded-md border p-3 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{PROVIDERS[p].label}</p>
                {providers.includes(p) ? <Badge tone="success">Connected</Badge> : <Badge>Not connected</Badge>}
              </div>
              <p className="mt-1 text-muted-foreground">{providers.includes(p) ? PROVIDERS[p].note : `Needs ${PROVIDERS[p].env.join(", ")}.`}</p>
            </div>
          ))}
          <p className="text-xs text-muted-foreground md:col-span-3">Not yet included: Google Gemini (its API could be added later) and Google AI Overviews, which have no official API.</p>
        </CardContent>
      </Card>

      {providers.length === 0 && <NotConfigured service="AI assistant APIs" env={["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "PERPLEXITY_API_KEY"]}>Visibility checks turn on once the site owner adds at least one of</NotConfigured>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-sm text-muted-foreground">Mention rate (latest answers)</p><p className="mt-2 font-display text-3xl font-bold">{mentionRate === null ? "—" : `${mentionRate}%`}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">Prompts tracked</p><p className="mt-2 font-display text-3xl font-bold">{prompts.length}<span className="text-lg text-muted-foreground"> / {ctx.limits.aiPrompts}</span></p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">Answers stored</p><p className="mt-2 font-display text-3xl font-bold">{runs.length.toLocaleString()}</p></Card>
      </div>

      {trend.length > 1 && (
        <Card>
          <CardHeader><CardTitle>Mention rate by day</CardTitle></CardHeader>
          <CardContent><TrendChart points={trend} max={100} suffix="%" /></CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Tracked prompts</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-4">
          <AddPromptForm />
          {prompts.length === 0 ? (
            <EmptyState icon={Sparkles} title="No prompts yet">Add the questions your customers ask, like &ldquo;best X for Y&rdquo; or &ldquo;X vs Y&rdquo;. Add competitors under Websites to compare share of voice.</EmptyState>
          ) : (
            <ul className="divide-y rounded-md border">
              {prompts.map((p) => (
                <li key={p.id} className="flex flex-col gap-3 p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-medium">{p.text}</p>
                      <p className="text-xs capitalize text-muted-foreground">{p.intent}{p.active ? "" : " · paused"}</p>
                    </div>
                    <div className="flex gap-1">
                      {p.active && providers.length > 0 && <RunPrompts promptIds={[p.id]} label="Run" />}
                      <form action={togglePrompt}><input type="hidden" name="promptId" value={p.id} /><input type="hidden" name="active" value={String(!p.active)} /><Button type="submit" variant="outline" size="sm">{p.active ? "Pause" : "Resume"}</Button></form>
                      <form action={deletePrompt}><input type="hidden" name="promptId" value={p.id} /><Button type="submit" variant="ghost" size="sm" aria-label="Delete prompt"><Trash2 /></Button></form>
                    </div>
                  </div>
                  <div className="grid gap-2 md:grid-cols-3">
                    {ALL.filter((m) => providers.includes(m) || latest.has(`${p.id}:${m}`)).map((m) => {
                      const r = latest.get(`${p.id}:${m}`);
                      const own = r?.brands?.find((b) => b.name === ctx.site.name);
                      return (
                        <details key={m} className="rounded-md bg-surface-muted/60 p-3 text-sm">
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
                            <span className="font-medium">{PROVIDERS[m].label}</span>
                            {!r ? <span className="flex items-center gap-1 text-muted-foreground"><Minus className="size-4" /> Not run</span> : r.brandMentioned ? <span className="flex items-center gap-1 text-success"><Check className="size-4" /> Mentioned{own ? ` #${own.position}` : " (cited)"}</span> : <span className="flex items-center gap-1 text-danger"><X className="size-4" /> Not mentioned</span>}
                          </summary>
                          {r && (
                            <div className="mt-2 flex flex-col gap-2">
                              <p className="text-xs text-muted-foreground">{r.ranAt.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })} · {r.providerModel}</p>
                              {(r.brands?.length ?? 0) > 0 && <p className="text-xs">Brands named: {r.brands!.map((b) => `${b.position}. ${b.name}`).join(", ")}</p>}
                              <p className="max-h-60 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed">{r.response}</p>
                              {(r.citations?.length ?? 0) > 0 && <p className="text-xs text-muted-foreground">Sources: {r.citations!.slice(0, 8).map((c) => c.domain).join(", ")}</p>}
                            </div>
                          )}
                        </details>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {latestRuns.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Share of voice</CardTitle><CardDescription>How many of the latest answers name each brand.</CardDescription></CardHeader>
            <CardContent>
              {voice.size === 0 ? <p className="text-sm text-muted-foreground">No tracked brand was named yet.</p> : (
                <ul className="flex flex-col gap-2 text-sm">
                  {[...voice.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => (
                    <li key={name}>
                      <div className="flex justify-between"><span className={name === ctx.site.name ? "font-semibold" : ""}>{name}</span><span>{n}/{latestRuns.length}</span></div>
                      <div className="mt-1 h-2 rounded-full bg-surface-muted"><div className="h-2 rounded-full bg-accent" style={{ width: `${(n / latestRuns.length) * 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Most cited sources</CardTitle><CardDescription>Sites the assistants pulled from. Getting mentioned on these helps.</CardDescription></CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-1.5 text-sm">
                {[...cited.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([d, n]) => (
                  <li key={d} className="flex justify-between"><span>{d}</span><span className="text-muted-foreground">{n}</span></li>
                ))}
                {cited.size === 0 && <li className="text-muted-foreground">No sources cited yet.</li>}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
