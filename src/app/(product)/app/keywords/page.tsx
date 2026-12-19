import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { KeyRound } from "lucide-react";
import { KeywordResearch } from "@/components/app/keywords/research";
import { KeywordTable } from "@/components/app/keywords/keyword-table";
import { ManualAdd } from "@/components/app/keywords/manual-add";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, PageHeader } from "@/components/ui";
import { db, schema } from "@/db";
import { cn } from "@/lib/utils";
import { services } from "@/server/config";
import { requireSite } from "@/server/context";
import { usedThisMonth } from "@/server/services/usage";

export const metadata: Metadata = { title: "Keywords", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/app/keywords">) {
  const ctx = await requireSite("/app/keywords");
  const group = (await searchParams).group;
  const all = await db().select().from(schema.keywords).where(eq(schema.keywords.siteId, ctx.site.id)).orderBy(desc(schema.keywords.tracked), desc(schema.keywords.volume), asc(schema.keywords.phrase));
  const groups = [...new Set(all.map((k) => k.cluster).filter(Boolean))] as string[];
  const rows = typeof group === "string" && group ? all.filter((k) => k.cluster === group) : all;
  const cfg = services();
  const used = await usedThisMonth(ctx.workspace.id, "keywords.research");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Keywords" description={`${all.length} of ${ctx.limits.trackedKeywords} saved for ${ctx.site.name}. ${used} of ${ctx.limits.keywordLookupsPerMonth} research lookups used this month.`} />
      <Card>
        <CardHeader>
          <CardTitle>Research</CardTitle>
          <CardDescription>Find new keyword ideas from a seed phrase.</CardDescription>
        </CardHeader>
        <CardContent><KeywordResearch dataforseo={cfg.dataforseo} ai={cfg.anthropic} /></CardContent>
      </Card>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Saved keywords</h2>
        {groups.length > 0 && (
          <nav aria-label="Filter by group" className="flex flex-wrap gap-2">
            {[null, ...groups].map((g) => (
              <Link key={g ?? "all"} href={g ? `/app/keywords?group=${encodeURIComponent(g)}` : "/app/keywords"} className={cn("rounded-full border px-3 py-1 text-sm", (group ?? null) === g || (!group && !g) ? "border-ink bg-ink text-white" : "bg-surface hover:bg-surface-muted")}>
                {g ?? "All"}
              </Link>
            ))}
          </nav>
        )}
        {rows.length === 0 ? (
          <EmptyState icon={KeyRound} title="No saved keywords yet">Research ideas above or add your own below.</EmptyState>
        ) : (
          <KeywordTable
            dataforseo={cfg.dataforseo}
            rows={rows.map((k) => ({ id: k.id, phrase: k.phrase, intent: k.intent, intentSource: k.intentSource, volume: k.volume, difficulty: k.difficulty, cpc: k.cpc, cluster: k.cluster, tracked: k.tracked, metricsSource: k.metricsSource, metricsUpdatedAt: k.metricsUpdatedAt?.toISOString() ?? null, source: k.source }))}
          />
        )}
      </section>
      <Card>
        <CardHeader><CardTitle>Add keywords by hand</CardTitle></CardHeader>
        <CardContent><ManualAdd /></CardContent>
      </Card>
    </div>
  );
}
