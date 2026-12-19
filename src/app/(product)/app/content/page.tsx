import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { FileText, Plus } from "lucide-react";
import { ARTICLE_STATUS } from "@/components/app/content/status";
import { Badge, buttonVariants, Card, EmptyState, PageHeader } from "@/components/ui";
import { db, schema } from "@/db";
import { cn } from "@/lib/utils";
import { requireSite } from "@/server/context";

export const metadata: Metadata = { title: "Articles", robots: { index: false } };

const FILTERS = ["all", "planned", "draft", "in_review", "scheduled", "published"] as const;

export default async function Page({ searchParams }: PageProps<"/app/content">) {
  const ctx = await requireSite("/app/content");
  const raw = (await searchParams).status;
  const filter = FILTERS.includes(raw as (typeof FILTERS)[number]) ? (raw as (typeof FILTERS)[number]) : "all";
  const rows = await db()
    .select()
    .from(schema.articles)
    .where(
      filter === "all"
        ? eq(schema.articles.siteId, ctx.site.id)
        : and(eq(schema.articles.siteId, ctx.site.id), eq(schema.articles.status, filter)),
    )
    .orderBy(desc(schema.articles.updatedAt))
    .limit(200);

  return (
    <div>
      <PageHeader
        title="Articles"
        description={`SEO articles for ${ctx.site.name}: plan, write, review and publish.`}
        actions={<Link href="/app/content/new" className={buttonVariants()}><Plus /> New article</Link>}
      />
      <nav aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === "all" ? "/app/content" : `/app/content?status=${f}`}
            aria-current={filter === f ? "page" : undefined}
            className={cn("rounded-full border px-3 py-1 text-sm", filter === f ? "border-ink bg-ink text-white" : "bg-surface hover:bg-surface-muted")}
          >
            {f === "all" ? "All" : ARTICLE_STATUS[f].label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <EmptyState icon={FileText} title={filter === "all" ? "No articles yet" : "Nothing with this status"} action={<Link href="/app/content/new" className={buttonVariants()}>Plan your first article</Link>}>
          Pick a keyword, let AI draft the plan, then review and publish.
        </EmptyState>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y">
            {rows.map((a) => (
              <li key={a.id}>
                <Link href={`/app/content/${a.id}`} className="flex flex-col gap-1 px-5 py-4 hover:bg-surface-muted/60 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{a.title}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {a.primaryKeyword ? `Keyword: ${a.primaryKeyword}` : "No keyword"} · {a.wordCount ? `${a.wordCount.toLocaleString()} words` : "No content yet"}
                      {a.plannedFor ? ` · ${a.status === "published" ? "Published" : "Planned for"} ${a.plannedFor.toLocaleDateString("en", { dateStyle: "medium" })}` : ""}
                    </p>
                  </div>
                  <Badge tone={ARTICLE_STATUS[a.status].tone} className="self-start sm:self-auto">{ARTICLE_STATUS[a.status].label}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
