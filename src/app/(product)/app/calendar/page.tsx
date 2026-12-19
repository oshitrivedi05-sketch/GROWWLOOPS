import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, gte, isNull, lt, ne } from "drizzle-orm";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ARTICLE_STATUS } from "@/components/app/content/status";
import { Badge, buttonVariants, Card, CardContent, CardHeader, CardTitle, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { db, schema } from "@/db";
import { monthGrid, parseMonth, shiftMonth } from "@/lib/calendar";
import { cn } from "@/lib/utils";
import { scheduleArticle } from "@/server/actions/articles";
import { requireSite } from "@/server/context";

export const metadata: Metadata = { title: "Content calendar", robots: { index: false } };

const DOT: Record<string, string> = { planned: "bg-stone-400", draft: "bg-amber-500", in_review: "bg-accent", scheduled: "bg-blue-500", published: "bg-green-600", generating: "bg-blue-300", failed: "bg-red-500" };

export default async function Page({ searchParams }: PageProps<"/app/calendar">) {
  const ctx = await requireSite("/app/calendar");
  const { year, month } = parseMonth((await searchParams).month);
  const weeks = monthGrid(year, month);
  const from = new Date(`${weeks[0][0]}T00:00:00Z`);
  const to = new Date(`${weeks.at(-1)![6]}T23:59:59Z`);
  const items = await db()
    .select({ id: schema.articles.id, title: schema.articles.title, status: schema.articles.status, plannedFor: schema.articles.plannedFor })
    .from(schema.articles)
    .where(and(eq(schema.articles.siteId, ctx.site.id), gte(schema.articles.plannedFor, from), lt(schema.articles.plannedFor, to)));
  const unscheduled = await db()
    .select({ id: schema.articles.id, title: schema.articles.title, status: schema.articles.status })
    .from(schema.articles)
    .where(and(eq(schema.articles.siteId, ctx.site.id), isNull(schema.articles.plannedFor), ne(schema.articles.status, "published")))
    .limit(50);
  const byDay = new Map<string, typeof items>();
  for (const it of items) {
    const key = it.plannedFor!.toISOString().slice(0, 10);
    byDay.set(key, [...(byDay.get(key) ?? []), it]);
  }
  const today = new Date().toISOString().slice(0, 10);
  const title = new Date(Date.UTC(year, month, 1)).toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Content calendar" description="Plan when each article goes out. Drag-free: set a date on any article and it shows here." actions={<Link href="/app/content/new" className={buttonVariants()}>New article</Link>} />
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>{title}</CardTitle>
          <div className="flex gap-1">
            <Link href={`/app/calendar?month=${shiftMonth(year, month, -1)}`} className={buttonVariants({ variant: "outline", size: "icon" })} aria-label="Previous month"><ChevronLeft /></Link>
            <Link href="/app/calendar" className={buttonVariants({ variant: "outline" })}>Today</Link>
            <Link href={`/app/calendar?month=${shiftMonth(year, month, 1)}`} className={buttonVariants({ variant: "outline", size: "icon" })} aria-label="Next month"><ChevronRight /></Link>
          </div>
        </CardHeader>
        <CardContent className="relative relative overflow-x-auto">
          <div className="grid min-w-[700px] grid-cols-7 border-l border-t text-sm">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="border-b border-r bg-surface-muted/60 px-2 py-1.5 text-xs font-semibold text-muted-foreground">{d}</div>)}
            {weeks.flat().map((day) => {
              const inMonth = Number(day.slice(5, 7)) - 1 === month;
              return (
                <div key={day} className={cn("min-h-24 border-b border-r p-1.5", !inMonth && "bg-surface-muted/30 text-muted-foreground")}>
                  <p className={cn("mb-1 text-xs", day === today && "inline-flex size-5 items-center justify-center rounded-full bg-ink font-semibold text-white")}>{Number(day.slice(8))}</p>
                  <ul className="flex flex-col gap-1">
                    {(byDay.get(day) ?? []).map((a) => (
                      <li key={a.id}>
                        <Link href={`/app/content/${a.id}`} className="flex items-start gap-1.5 rounded px-1 py-0.5 text-xs hover:bg-surface-muted" title={`${a.title} (${ARTICLE_STATUS[a.status].label})`}>
                          <span className={cn("mt-1 size-2 shrink-0 rounded-full", DOT[a.status])} />
                          <span className="line-clamp-2">{a.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
            {["planned", "draft", "in_review", "scheduled", "published"].map((s) => <span key={s} className="flex items-center gap-1"><span className={cn("size-2 rounded-full", DOT[s])} />{ARTICLE_STATUS[s].label}</span>)}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Not scheduled yet</CardTitle></CardHeader>
        <CardContent>
          {unscheduled.length === 0 ? <p className="text-sm text-muted-foreground">Every unpublished article has a date.</p> : (
            <ul className="divide-y">
              {unscheduled.map((a) => (
                <li key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <Link href={`/app/content/${a.id}`} className="font-medium hover:underline">{a.title}</Link>
                    <Badge tone={ARTICLE_STATUS[a.status].tone}>{ARTICLE_STATUS[a.status].label}</Badge>
                  </div>
                  <form action={scheduleArticle} className="flex gap-2">
                    <input type="hidden" name="articleId" value={a.id} />
                    <label htmlFor={`d-${a.id}`} className="sr-only">Date for {a.title}</label>
                    <input id={`d-${a.id}`} type="date" name="date" required className="h-9 rounded-md border bg-surface px-2 text-sm" min={today} />
                    <SubmitButton size="sm" variant="outline">Schedule</SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
