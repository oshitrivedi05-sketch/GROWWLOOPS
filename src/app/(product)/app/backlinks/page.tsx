import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { Link2, Trash2 } from "lucide-react";
import { AddBacklinkForms, CheckButton } from "@/components/app/backlinks/backlink-forms";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, PageHeader } from "@/components/ui";
import { db, schema } from "@/db";
import { deleteBacklink } from "@/server/actions/backlinks";
import { backlinkState } from "@/lib/backlink-state";
import { requireSite } from "@/server/context";

export const metadata: Metadata = { title: "Backlinks", robots: { index: false } };

const STATUS = {
  active: { label: "Live", tone: "success" },
  lost: { label: "Lost", tone: "danger" },
  broken: { label: "Unreachable", tone: "warning" },
  unverified: { label: "Couldn't verify", tone: "neutral" },
  unchecked: { label: "Not checked yet", tone: "neutral" },
} as const;

export default async function Page() {
  const ctx = await requireSite("/app/backlinks");
  const links = await db().select().from(schema.backlinks).where(eq(schema.backlinks.siteId, ctx.site.id)).orderBy(desc(schema.backlinks.firstSeenAt)).limit(1000);
  const state = (l: (typeof links)[number]) => backlinkState(l);
  const live = links.filter((l) => state(l) === "active");
  const gone = links.filter((l) => state(l) === "lost" || state(l) === "broken");
  const domains = new Map<string, { total: number; live: number; followed: number }>();
  for (const l of links) {
    const d = domains.get(l.sourceDomain) ?? { total: 0, live: 0, followed: 0 };
    d.total++;
    if (state(l) === "active") {
      d.live++;
      if (!l.nofollow) d.followed++;
    }
    domains.set(l.sourceDomain, d);
  }
  const stats = [
    { label: "Tracked backlinks", value: links.length },
    { label: "Live (last check)", value: live.length },
    { label: "Lost or unreachable", value: gone.length },
    { label: "Referring domains", value: domains.size },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Backlinks"
        description={`Track the links pointing to ${ctx.site.name}. GrowLoop visits each linking page to confirm the link is still there and whether it's followed.`}
        actions={links.length ? <CheckButton /> : null}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-2 font-display text-3xl font-bold">{s.value.toLocaleString()}</p>
          </Card>
        ))}
      </div>
      {links.length === 0 ? (
        <EmptyState icon={Link2} title="No backlinks tracked yet">
          Add links you&apos;ve earned or import a list. GrowLoop doesn&apos;t invent backlinks: discovering unknown links needs a backlink index such as Search Console&apos;s Links report, whose export you can paste below.
        </EmptyState>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Referring domains</CardTitle>
              <CardDescription>Grouped from your tracked links.</CardDescription>
            </CardHeader>
            <CardContent className="relative relative overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr><th className="py-2">Domain</th><th className="py-2 text-right">Links</th><th className="py-2 text-right">Live</th><th className="py-2 text-right">Followed</th></tr>
                </thead>
                <tbody className="divide-y">
                  {[...domains.entries()].sort((a, b) => b[1].live - a[1].live || b[1].total - a[1].total).slice(0, 50).map(([d, v]) => (
                    <tr key={d}><td className="py-2 font-medium">{d}</td><td className="py-2 text-right">{v.total}</td><td className="py-2 text-right">{v.live}</td><td className="py-2 text-right">{v.followed}</td></tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
          <Card className="overflow-hidden">
            <div className="relative relative overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface-muted/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr><th className="px-4 py-2">Linking page</th><th className="px-4 py-2">Your page</th><th className="px-4 py-2">Anchor</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Last checked</th><th className="px-4 py-2"><span className="sr-only">Delete</span></th></tr>
                </thead>
                <tbody className="divide-y">
                  {links.map((l) => (
                    <tr key={l.id} className="align-top">
                      <td className="max-w-xs px-4 py-3"><a href={l.sourceUrl} target="_blank" rel="noreferrer nofollow" className="break-all font-medium hover:underline">{l.sourceUrl}</a>{l.notes && <p className="text-xs text-muted-foreground">{l.notes}</p>}</td>
                      <td className="max-w-[14rem] break-all px-4 py-3 text-muted-foreground">{l.targetUrl}</td>
                      <td className="px-4 py-3">{l.anchor ?? "—"}{state(l) === "active" && l.nofollow && <Badge className="ml-1">nofollow</Badge>}</td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS[state(l)].tone}>{STATUS[state(l)].label}</Badge>
                        {l.checkDetail && <p className="mt-1 text-xs text-muted-foreground">{l.checkDetail}</p>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{l.lastCheckedAt ? l.lastCheckedAt.toLocaleDateString("en", { dateStyle: "medium" }) : "—"}</td>
                      <td className="px-4 py-3">
                        <form action={deleteBacklink}><input type="hidden" name="backlinkId" value={l.id} /><Button type="submit" variant="ghost" size="sm" className="h-8 w-8 p-0" aria-label="Stop tracking this backlink"><Trash2 /></Button></form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
      <Card>
        <CardHeader><CardTitle>Add backlinks</CardTitle></CardHeader>
        <CardContent><AddBacklinkForms siteUrl={ctx.site.url} /></CardContent>
      </Card>
    </div>
  );
}
