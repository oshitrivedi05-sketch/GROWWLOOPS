import type { Metadata } from "next";
import { NewArticleForms } from "@/components/app/content/new-article";
import { PageHeader } from "@/components/ui";
import { services } from "@/server/config";
import { requireSite } from "@/server/context";
import { usedThisMonth } from "@/server/services/usage";

export const metadata: Metadata = { title: "New article", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/app/content/new">) {
  const ctx = await requireSite("/app/content/new");
  const keyword = (await searchParams).keyword;
  const used = await usedThisMonth(ctx.workspace.id, "article.generated");
  return (
    <div>
      <PageHeader
        title="New article"
        description={`For ${ctx.site.name}. ${used} of ${ctx.limits.articlesPerMonth} AI articles used this month.`}
      />
      <NewArticleForms siteId={ctx.site.id} aiReady={services().anthropic} defaultKeyword={typeof keyword === "string" ? keyword.slice(0, 120) : undefined} />
    </div>
  );
}
