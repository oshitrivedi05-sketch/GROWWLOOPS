import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { ArrowRight, BarChart3, CheckCircle2, Circle, FileText, KeyRound, Link2, Sparkles } from "lucide-react";
import { Alert, buttonVariants, Card, CardContent, CardHeader, CardTitle, PageHeader } from "@/components/ui";
import { db, schema } from "@/db";
import { backlinkState } from "@/lib/backlink-state";
import { requireSite } from "@/server/context";
import { usageSummary } from "@/server/services/usage";
import { trialDaysLeft } from "@/server/services/workspaces";

export const metadata: Metadata = { title: "Overview", robots: { index: false } };

export default async function Page() {
  const ctx = await requireSite("/app");
  const siteId = ctx.site.id;
  const d = db();

  const [latestAudit, articleRows, [kw], linkRows, [vis], [prompts], recent, usage, publishing] = await Promise.all([
    d.select({ id: schema.audits.id, score: schema.audits.score, finishedAt: schema.audits.finishedAt }).from(schema.audits)
      .where(eq(schema.audits.siteId, siteId)).orderBy(desc(schema.audits.finishedAt)).limit(1),
    d.select({ status: schema.articles.status, n: count() }).from(schema.articles).where(eq(schema.articles.siteId, siteId)).groupBy(schema.articles.status),
    d.select({ total: count(), tracked: sql<number>`count(*) filter (where ${schema.keywords.tracked})::int` }).from(schema.keywords).where(eq(schema.keywords.siteId, siteId)),
    d.select({ status: schema.backlinks.status, lastCheckedAt: schema.backlinks.lastCheckedAt, lastHttpStatus: schema.backlinks.lastHttpStatus }).from(schema.backlinks).where(eq(schema.backlinks.siteId, siteId)).limit(5000),
    d.select({ runs: count(), mentioned: sql<number>`count(*) filter (where ${schema.aiPromptRuns.brandMentioned})::int` })
      .from(schema.aiPromptRuns).innerJoin(schema.aiPrompts, eq(schema.aiPrompts.id, schema.aiPromptRuns.promptId))
      .where(and(eq(schema.aiPrompts.siteId, siteId), gte(schema.aiPromptRuns.ranAt, sql`now() - interval '30 days'`))),
    d.select({ n: count() }).from(schema.aiPrompts).where(eq(schema.aiPrompts.siteId, siteId)),
    d.select().from(schema.activities).where(eq(schema.activities.siteId, siteId)).orderBy(desc(schema.activities.createdAt)).limit(8),
    usageSummary(ctx.workspace.id, ctx.limits),
    d.select({ id: schema.integrations.id }).from(schema.integrations).where(eq(schema.integrations.siteId, siteId)).limit(1),
  ]);

  const audit = latestAudit[0];
  const articles = Object.fromEntries(articleRows.map((r) => [r.status, Number(r.n)])) as Record<string, number>;
  const articleTotal = Object.values(articles).reduce((a, b) => a + b, 0);
  const links: Record<string, number> = {};
  for (const r of linkRows) links[backlinkState(r)] = (links[backlinkState(r)] ?? 0) + 1;
  const mentionRate = vis.runs > 0 ? Math.round((Number(vis.mentioned) / Number(vis.runs)) * 100) : null;

  const steps = [
    { done: true, label: "Add your website", href: "/app/sites" },
    { done: Boolean(audit), label: "Run your first site audit", href: "/app/audits" },
    { done: Number(kw.total) > 0, label: "Add keywords to target", href: "/app/keywords" },
    { done: articleTotal > 0, label: "Plan your first article", href: "/app/content/new" },
    { done: Number(prompts.n) > 0, label: "Track a question in AI assistants", href: "/app/visibility" },
    { done: publishing.length > 0, label: "Connect WordPress or a webhook for publishing", href: "/app/settings" },
  ];
  const remaining = steps.filter((s) => !s.done);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Overview: ${ctx.site.name}`} description={`Everything GrowLoop knows about ${ctx.site.url}. All numbers come from your own audits, articles, keywords and checks.`} />

      {ctx.plan === "trial" && ctx.workspace.trialEndsAt && (
        <Alert tone="info">
          Free trial: {trialDaysLeft(ctx.workspace.trialEndsAt)} days left. <Link href="/app/billing" className="font-semibold underline">See plans</Link>
        </Alert>
      )}
      {ctx.plan === "free" && ctx.workspace.plan === "trial" && (
        <Alert tone="warning">Your trial has ended, so Free plan limits apply. <Link href="/app/billing" className="font-semibold underline">Upgrade</Link></Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile href={audit ? `/app/audits/${audit.id}` : "/app/audits"} icon={BarChart3} label="Site audit score"
          value={audit ? `${audit.score}/100` : "Not run yet"}
          note={audit?.finishedAt ? `Last run ${audit.finishedAt.toLocaleDateString("en", { dateStyle: "medium" })}` : "Run an audit to get a score"} />
        <Tile href="/app/content" icon={FileText} label="Articles"
          value={String(articleTotal)}
          note={articleTotal ? `${articles.published ?? 0} published · ${(articles.draft ?? 0) + (articles.in_review ?? 0)} drafts · ${articles.scheduled ?? 0} scheduled` : "None yet"} />
        <Tile href="/app/keywords" icon={KeyRound} label="Keywords" value={String(kw.total)} note={`${kw.tracked} tracked`} />
        <Tile href="/app/backlinks" icon={Link2} label="Backlinks"
          value={String(linkRows.length)}
          note={`${links.active ?? 0} live · ${links.lost ?? 0} lost · ${links.broken ?? 0} broken`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Recent activity</CardTitle></CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing yet. Audits, articles, lost backlinks and AI checks will show up here.</p>
            ) : (
              <ul className="divide-y">
                {recent.map((a) => (
                  <li key={a.id} className="flex items-start justify-between gap-4 py-2.5 text-sm">
                    <span>{a.summary}</span>
                    <time className="shrink-0 text-xs text-muted-foreground" dateTime={a.createdAt.toISOString()}>
                      {a.createdAt.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="size-4" /> AI visibility</CardTitle></CardHeader>
            <CardContent className="text-sm">
              {mentionRate === null ? (
                <p className="text-muted-foreground">No checks in the last 30 days. <Link className="font-semibold text-primary" href="/app/visibility">Run a check</Link></p>
              ) : (
                <p><span className="font-display text-3xl font-bold">{mentionRate}%</span><br /><span className="text-muted-foreground">of {vis.runs} AI answers mentioned you in the last 30 days</span></p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>This month&apos;s usage</CardTitle></CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-1.5 text-sm">
                {usage.map((u) => (
                  <li key={u.kind} className="flex justify-between"><span className="capitalize">{u.label}</span><span className="text-muted-foreground">{u.used} / {u.limit}</span></li>
                ))}
              </ul>
              <Link href="/app/billing" className="mt-3 inline-block text-sm font-semibold text-primary">Billing and plans</Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {remaining.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Get set up ({steps.length - remaining.length} of {steps.length} done)</CardTitle></CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2">
              {steps.map((s) => (
                <li key={s.label}>
                  <Link href={s.href} className="flex items-center gap-2 text-sm hover:underline">
                    {s.done ? <CheckCircle2 className="size-4 text-success" /> : <Circle className="size-4 text-muted-foreground" />}
                    <span className={s.done ? "text-muted-foreground line-through" : ""}>{s.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={remaining[0].href} className={buttonVariants({ className: "mt-4", size: "sm" })}>{remaining[0].label} <ArrowRight /></Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Tile({ href, icon: Icon, label, value, note }: { href: string; icon: React.ComponentType<{ className?: string }>; label: string; value: string; note: string }) {
  return (
    <Link href={href} className="group">
      <Card className="h-full p-5 transition-colors group-hover:bg-surface-muted/60">
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="size-4" /> {label}</p>
        <p className="mt-2 font-display text-2xl font-bold">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{note}</p>
      </Card>
    </Link>
  );
}
