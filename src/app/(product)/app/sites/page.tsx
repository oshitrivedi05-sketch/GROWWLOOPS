import type { Metadata } from "next";
import Link from "next/link";
import { inArray } from "drizzle-orm";
import { Plus } from "lucide-react";
import { SiteForm } from "@/components/app/sites/site-form";
import { CompetitorList, DeleteSiteForm } from "@/components/app/sites/site-extras";
import { Badge, buttonVariants, Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader } from "@/components/ui";
import { db, schema } from "@/db";
import { domainOf } from "@/lib/url";
import { requireContext } from "@/server/context";

export const metadata: Metadata = { title: "Websites", robots: { index: false } };

export default async function Page() {
  const ctx = await requireContext("/app/sites");
  const limit = ctx.limits.sites;
  const competitors = ctx.sites.length
    ? await db().select().from(schema.competitors).where(inArray(schema.competitors.siteId, ctx.sites.map((s) => s.id)))
    : [];
  const canAdd = limit === "unlimited" || ctx.sites.length < limit;

  return (
    <div>
      <PageHeader
        title="Websites"
        description={`${ctx.sites.length} of ${limit === "unlimited" ? "unlimited" : limit} on your plan. Each website has its own audits, keywords, articles and reports.`}
        actions={
          canAdd ? (
            <Link href="/onboarding" className={buttonVariants()}>
              <Plus /> Add website
            </Link>
          ) : (
            <Link href="/app/billing" className={buttonVariants({ variant: "outline" })}>
              Upgrade for more websites
            </Link>
          )
        }
      />
      <div className="flex flex-col gap-6">
        {ctx.sites.map((s) => (
          <Card key={s.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{s.name}</CardTitle>
                <a href={s.url} target="_blank" rel="noreferrer" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
                  {domainOf(s.url)}
                </a>
                {ctx.site?.id === s.id && <Badge tone="primary">Current</Badge>}
              </div>
              <CardDescription>Added {s.createdAt.toLocaleDateString("en", { dateStyle: "medium" })}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-8">
              <SiteForm site={s} />
              <section>
                <h3 className="mb-2 text-sm font-semibold">Competitors</h3>
                <CompetitorList siteId={s.id} competitors={competitors.filter((c) => c.siteId === s.id)} />
              </section>
              <section className="border-t pt-5">
                <h3 className="mb-2 text-sm font-semibold text-danger">Delete website</h3>
                <DeleteSiteForm siteId={s.id} domain={domainOf(s.url)} />
              </section>
            </CardContent>
          </Card>
        ))}
        {ctx.sites.length === 0 && (
          <Card>
            <CardContent className="pt-5">
              <p className="text-sm text-muted-foreground">No websites yet.</p>
              <Link href="/onboarding" className={buttonVariants({ className: "mt-3" })}>
                Add your website
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
