"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Alert, Button, Input, NotConfigured, Textarea } from "@/components/ui";
import { Field } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { createBlankArticle } from "@/server/actions/articles";
import { ActionForm } from "../action-form";

export function NewArticleForms({ siteId, aiReady, defaultKeyword }: { siteId: string; aiReady: boolean; defaultKeyword?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPlan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = { siteId, topic: String(form.get("topic") ?? "").trim(), keyword: String(form.get("keyword") ?? "").trim(), instructions: String(form.get("instructions") ?? "").trim() || undefined };
    if (payload.topic.length < 3) return setError("Describe the topic in a few words.");
    if (payload.keyword.length < 2) return setError("Enter the main keyword you want to rank for.");
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/content/brief", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Planning failed. Please try again.");
      router.push(`/app/content/${data.id}`);
    } catch (err) {
      setPending(false);
      setError((err as Error).message);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className="rounded-lg border bg-surface p-5">
        <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-accent" /> Plan it with AI</h2>
        <p className="mt-1 text-sm text-muted-foreground">Claude drafts the title, meta tags and outline. You review them, then it writes the article.</p>
        {aiReady ? (
          <form onSubmit={onPlan} noValidate className="mt-4 flex flex-col gap-4">
            <Field label="Topic" htmlFor="topic" hint="What should the article help the reader do or understand?">
              <Input id="topic" name="topic" placeholder="How to choose a cold brew ratio at home" maxLength={300} />
            </Field>
            <Field label="Primary keyword" htmlFor="keyword">
              <Input id="keyword" name="keyword" placeholder="cold brew ratio" defaultValue={defaultKeyword} maxLength={120} />
            </Field>
            <Field label="Instructions (optional)" htmlFor="instructions" hint="Tone, products to mention, points to avoid.">
              <Textarea id="instructions" name="instructions" maxLength={1500} placeholder="Friendly, practical. Mention our Colombia beans once." />
            </Field>
            {error && <Alert tone="danger">{error}</Alert>}
            <div>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
                {pending ? "Planning (about 30 seconds)…" : "Generate plan"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="mt-4"><NotConfigured service="AI writing (Anthropic)" env={["ANTHROPIC_API_KEY"]} /></div>
        )}
      </section>
      <section className="rounded-lg border bg-surface p-5">
        <h2 className="font-semibold">Write it yourself</h2>
        <p className="mt-1 text-sm text-muted-foreground">Start a blank draft with the editor and SEO checks.</p>
        <ActionForm action={createBlankArticle} className="mt-4 flex flex-col gap-4">
          <Field label="Title" htmlFor="blank-title">
            <Input id="blank-title" name="title" maxLength={200} />
          </Field>
          <Field label="Primary keyword (optional)" htmlFor="blank-keyword">
            <Input id="blank-keyword" name="keyword" defaultValue={defaultKeyword} maxLength={120} />
          </Field>
          <div><SubmitButton variant="outline" pendingText="Creating…">Create draft</SubmitButton></div>
        </ActionForm>
      </section>
    </div>
  );
}
