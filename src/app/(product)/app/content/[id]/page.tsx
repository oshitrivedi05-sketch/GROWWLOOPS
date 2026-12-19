import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ArticleEditor } from "@/components/app/content/article-editor";
import { services } from "@/server/config";
import { requireContext } from "@/server/context";
import { publishingConfig } from "@/server/publishing";
import { ownedArticle } from "@/server/services/articles";

export const metadata: Metadata = { title: "Edit article", robots: { index: false } };

export default async function Page({ params }: PageProps<"/app/content/[id]">) {
  const ctx = await requireContext("/app/content");
  const { id } = await params;
  const found = await ownedArticle(ctx.workspace.id, id);
  if (!found) notFound();
  const { article, site } = found;
  const pub = await publishingConfig(site.id);

  return (
    <div>
      <Link href="/app/content" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All articles
      </Link>
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight">{article.title}</h1>
      <ArticleEditor
        key={article.updatedAt.toISOString()}
        aiReady={services().anthropic}
        publishing={{ wordpress: Boolean(pub.wordpress), webhook: Boolean(pub.webhook) }}
        article={{
          id: article.id,
          title: article.title,
          slug: article.slug,
          metaTitle: article.metaTitle,
          metaDescription: article.metaDescription,
          primaryKeyword: article.primaryKeyword,
          secondaryKeywords: article.secondaryKeywords ?? [],
          instructions: article.instructions,
          contentMarkdown: article.contentMarkdown,
          outline: article.outline ?? [],
          status: article.status,
          plannedFor: article.plannedFor ? article.plannedFor.toISOString().slice(0, 10) : null,
          publishedUrl: article.publishedUrl,
          publishTarget: article.publishTarget,
          publishError: article.publishError,
          generatedBy: article.generatedBy,
        }}
      />
    </div>
  );
}
