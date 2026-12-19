"use client";

import { useRouter } from "next/navigation";
import { useActionState, useMemo, useState } from "react";
import { CheckCircle2, Download, Loader2, Plus, Sparkles, Trash2, XCircle } from "lucide-react";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, NotConfigured, Textarea } from "@/components/ui";
import { Field, Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { articleChecks } from "@/lib/article-seo";
import { markdownToHtml } from "@/lib/markdown";
import { cn } from "@/lib/utils";
import { deleteArticle, publishArticleAction, saveArticle } from "@/server/actions/articles";
import { ARTICLE_STATUS } from "./status";

type Section = { heading: string; points: string[] };
export type EditorArticle = {
  id: string;
  title: string;
  slug: string;
  metaTitle: string | null;
  metaDescription: string | null;
  primaryKeyword: string | null;
  secondaryKeywords: string[];
  instructions: string | null;
  contentMarkdown: string | null;
  outline: Section[];
  status: string;
  plannedFor: string | null;
  publishedUrl: string | null;
  publishTarget: string | null;
  publishError: string | null;
  generatedBy: string | null;
};

function download(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function ArticleEditor({ article, aiReady, publishing }: { article: EditorArticle; aiReady: boolean; publishing: { wordpress: boolean; webhook: boolean } }) {
  const router = useRouter();
  const [saveState, saveAction] = useActionState(saveArticle, {});
  const [pubState, pubAction] = useActionState(publishArticleAction, {});
  const [title, setTitle] = useState(article.title);
  const [slug, setSlug] = useState(article.slug);
  const [metaTitle, setMetaTitle] = useState(article.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(article.metaDescription ?? "");
  const [keyword, setKeyword] = useState(article.primaryKeyword ?? "");
  const [content, setContent] = useState(article.contentMarkdown ?? "");
  const [outline, setOutline] = useState<Section[]>(article.outline);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [status, setStatus] = useState(article.status === "generating" || article.status === "failed" ? "draft" : article.status);
  const [writing, setWriting] = useState(false);
  const [writeError, setWriteError] = useState<string | null>(null);
  const [words, setWords] = useState(1500);

  const checks = useMemo(() => articleChecks({ title, metaTitle, metaDescription, primaryKeyword: keyword, contentMarkdown: content, slug }), [title, metaTitle, metaDescription, keyword, content, slug]);
  const passed = checks.filter((c) => c.ok).length;

  async function writeWithAi() {
    if (content.trim().length > 200 && !confirm("Replace the current article text with a new AI draft? Save first if you want to keep edits to the outline.")) return;
    setWriting(true);
    setWriteError(null);
    try {
      const res = await fetch(`/api/content/${article.id}/write`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetWords: words }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Writing failed. Please try again.");
      router.refresh();
      window.location.reload();
    } catch (err) {
      setWriteError((err as Error).message);
      setWriting(false);
    }
  }

  const updateSection = (i: number, patch: Partial<Section>) => setOutline((o) => o.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <form action={saveAction} className="flex min-w-0 flex-col gap-6" noValidate>
        <input type="hidden" name="articleId" value={article.id} />
        <input type="hidden" name="outline" value={JSON.stringify(outline.filter((s) => s.heading.trim()))} />
        <input type="hidden" name="contentMarkdown" value={content} />

        <Card>
          <CardContent className="flex flex-col gap-4 pt-5">
            <Field label="Title" htmlFor="title" error={saveState.fields?.title}>
              <Input id="title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Primary keyword" htmlFor="primaryKeyword">
                <Input id="primaryKeyword" name="primaryKeyword" value={keyword} onChange={(e) => setKeyword(e.target.value)} maxLength={120} />
              </Field>
              <Field label="URL slug" htmlFor="slug">
                <Input id="slug" name="slug" value={slug} onChange={(e) => setSlug(e.target.value)} maxLength={100} />
              </Field>
            </div>
            <Field label={`Meta title (${metaTitle.length}/60)`} htmlFor="metaTitle">
              <Input id="metaTitle" name="metaTitle" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} maxLength={120} />
            </Field>
            <Field label={`Meta description (${metaDescription.length}/160)`} htmlFor="metaDescription">
              <Textarea id="metaDescription" name="metaDescription" value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} maxLength={320} className="min-h-20" />
            </Field>
            <Field label="Secondary keywords" htmlFor="secondaryKeywords" hint="Comma separated.">
              <Input id="secondaryKeywords" name="secondaryKeywords" defaultValue={article.secondaryKeywords.join(", ")} maxLength={1000} />
            </Field>
            <Field label="Instructions for the AI writer" htmlFor="instructions">
              <Textarea id="instructions" name="instructions" defaultValue={article.instructions ?? ""} maxLength={1500} className="min-h-20" />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Outline</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {outline.length === 0 && <p className="text-sm text-muted-foreground">No sections yet. Add the H2 sections the article should cover.</p>}
            {outline.map((s, i) => (
              <div key={i} className="flex flex-col gap-2 rounded-md border p-3">
                <div className="flex gap-2">
                  <label htmlFor={`h-${i}`} className="sr-only">Section {i + 1} heading</label>
                  <Input id={`h-${i}`} value={s.heading} onChange={(e) => updateSection(i, { heading: e.target.value })} placeholder="Section heading" />
                  <Button type="button" variant="ghost" size="icon" aria-label={`Remove section ${i + 1}`} onClick={() => setOutline((o) => o.filter((_, j) => j !== i))}>
                    <Trash2 />
                  </Button>
                </div>
                <label htmlFor={`p-${i}`} className="sr-only">Points for section {i + 1}</label>
                <Textarea id={`p-${i}`} className="min-h-16 text-sm" value={s.points.join("\n")} onChange={(e) => updateSection(i, { points: e.target.value.split("\n").slice(0, 10) })} placeholder="One point per line" />
              </div>
            ))}
            <div>
              <Button type="button" variant="outline" size="sm" onClick={() => setOutline((o) => [...o, { heading: "", points: [] }])}>
                <Plus /> Add section
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Article</CardTitle>
            <div role="tablist" aria-label="Editor view" className="flex rounded-md border p-0.5 text-sm">
              {(["write", "preview"] as const).map((t) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("rounded px-3 py-1 capitalize", tab === t ? "bg-ink text-white" : "text-muted-foreground")}>
                  {t}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 rounded-md bg-surface-muted/70 p-3 sm:flex-row sm:items-center sm:justify-between">
              {aiReady ? (
                <>
                  <div className="flex items-center gap-2 text-sm">
                    <label htmlFor="words">Length</label>
                    <Select id="words" value={words} onChange={(e) => setWords(Number(e.target.value))} className="h-8 w-36">
                      {[800, 1200, 1500, 2000, 2500].map((w) => <option key={w} value={w}>~{w.toLocaleString()} words</option>)}
                    </Select>
                  </div>
                  <Button type="button" size="sm" onClick={writeWithAi} disabled={writing || outline.length === 0}>
                    {writing ? <Loader2 className="animate-spin" /> : <Sparkles />}
                    {writing ? "Writing (1-3 minutes)…" : content.trim().length > 200 ? "Rewrite with AI" : "Write with AI"}
                  </Button>
                </>
              ) : (
                <NotConfigured service="AI writing (Anthropic)" env={["ANTHROPIC_API_KEY"]} />
              )}
            </div>
            {writeError && <Alert tone="danger">{writeError}</Alert>}
            {article.generatedBy && <p className="text-xs text-muted-foreground">AI-assisted draft ({article.generatedBy.replace("anthropic:", "")}). Review facts before publishing.</p>}
            {tab === "write" ? (
              <>
                <label htmlFor="content" className="sr-only">Article Markdown</label>
                <Textarea id="content" value={content} onChange={(e) => setContent(e.target.value)} className="min-h-[480px] font-mono text-sm" placeholder="# Title&#10;&#10;Write in Markdown…" />
              </>
            ) : (
              <article className="prose-article min-h-[480px] rounded-md border p-5" dangerouslySetInnerHTML={{ __html: markdownToHtml(content) }} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-4 pt-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status" htmlFor="status">
                <Select id="status" name="status" value={status} onChange={(e) => setStatus(e.target.value)}>
                  {["planned", "draft", "in_review", "scheduled", "published"].map((s) => <option key={s} value={s}>{ARTICLE_STATUS[s].label}</option>)}
                </Select>
              </Field>
              <Field label="Planned / publish date" htmlFor="plannedFor" hint="Shows on the content calendar.">
                <Input id="plannedFor" name="plannedFor" type="date" defaultValue={article.plannedFor ?? ""} />
              </Field>
            </div>
            {status === "published" && (
              <Field label="Published URL (if you published it elsewhere)" htmlFor="publishedUrl">
                <Input id="publishedUrl" name="publishedUrl" defaultValue={article.publishedUrl ?? ""} placeholder="https://…" />
              </Field>
            )}
            {saveState.error && <Alert tone="danger">{saveState.error}</Alert>}
            {saveState.ok && <Alert tone="success">{saveState.message}</Alert>}
            <div className="flex flex-wrap gap-2">
              <SubmitButton pendingText="Saving…">Save article</SubmitButton>
              <Button type="button" variant="outline" onClick={() => download(`${slug || "article"}.md`, content, "text/markdown")}><Download /> Markdown</Button>
              <Button type="button" variant="outline" onClick={() => download(`${slug || "article"}.html`, `<!doctype html><html><head><meta charset="utf-8"><title>${metaTitle || title}</title><meta name="description" content="${metaDescription.replace(/"/g, "&quot;")}"></head><body>${markdownToHtml(content)}</body></html>`, "text/html")}><Download /> HTML</Button>
            </div>
          </CardContent>
        </Card>
      </form>

      <aside className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>On-page checks</CardTitle>
            <p className="text-sm text-muted-foreground">{passed} of {checks.length} passing</p>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2.5 text-sm">
              {checks.map((c) => (
                <li key={c.id} className="flex gap-2">
                  {c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-danger" />}
                  <span><span className="font-medium">{c.label}</span><br /><span className="text-muted-foreground">{c.detail}</span></span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Publish</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {article.publishedUrl && (
              <p className="text-sm">Live at <a href={article.publishedUrl} target="_blank" rel="noreferrer" className="break-all font-medium underline">{article.publishedUrl}</a></p>
            )}
            {article.publishError && <Alert tone="danger" title="Last publish failed">{article.publishError}</Alert>}
            {!publishing.wordpress && !publishing.webhook ? (
              <p className="text-sm text-muted-foreground">Connect WordPress or a webhook in <a href="/app/settings" className="font-medium underline">Settings</a> to publish from here. Save your edits first.</p>
            ) : (
              <form action={pubAction} className="flex flex-col gap-2">
                <input type="hidden" name="articleId" value={article.id} />
                <p className="text-xs text-muted-foreground">Publishes the last saved version.</p>
                {publishing.wordpress && (
                  <>
                    <Button type="submit" name="target" value="wordpress" onClick={(e) => { (e.currentTarget.form!.elements.namedItem("wpStatus") as HTMLInputElement).value = "publish"; }}>Publish to WordPress</Button>
                    <Button type="submit" name="target" value="wordpress" variant="outline" onClick={(e) => { (e.currentTarget.form!.elements.namedItem("wpStatus") as HTMLInputElement).value = "draft"; }}>Send to WordPress as draft</Button>
                    <input type="hidden" name="wpStatus" defaultValue="publish" />
                  </>
                )}
                {publishing.webhook && <Button type="submit" name="target" value="webhook" variant="outline">Send to webhook</Button>}
                {pubState.error && <Alert tone="danger">{pubState.error}</Alert>}
                {pubState.ok && <Alert tone="success">{pubState.message}</Alert>}
              </form>
            )}
          </CardContent>
        </Card>

        <form action={deleteArticle} onSubmit={(e) => { if (!confirm("Delete this article? This can't be undone.")) e.preventDefault(); }}>
          <input type="hidden" name="articleId" value={article.id} />
          <Button type="submit" variant="ghost" className="w-full text-danger"><Trash2 /> Delete article</Button>
        </form>
        <Badge tone={ARTICLE_STATUS[article.status]?.tone ?? "neutral"} className="self-start">Saved status: {ARTICLE_STATUS[article.status]?.label ?? article.status}</Badge>
      </aside>
    </div>
  );
}
