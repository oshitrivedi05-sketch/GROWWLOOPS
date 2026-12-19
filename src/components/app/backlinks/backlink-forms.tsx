"use client";

import { useActionState } from "react";
import { RefreshCw } from "lucide-react";
import { Alert, Input, Textarea } from "@/components/ui";
import { Field } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { addBacklinks, checkBacklinks } from "@/server/actions/backlinks";
import { ActionForm } from "../action-form";

export function CheckButton() {
  const [state, action] = useActionState(checkBacklinks, {});
  return (
    <form action={action} className="flex flex-col items-start gap-2">
      <SubmitButton pendingText="Visiting linking pages…"><RefreshCw /> Check links now</SubmitButton>
      {state.error && <Alert tone="danger">{state.error}</Alert>}
      {state.ok && <Alert tone="success">{state.message}</Alert>}
    </form>
  );
}

export function AddBacklinkForms({ siteUrl }: { siteUrl: string }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ActionForm action={addBacklinks} resetOnSuccess className="flex flex-col gap-3">
        <h3 className="font-semibold">Add one</h3>
        <Field label="Page that links to you" htmlFor="bl-source">
          <Input id="bl-source" name="sourceUrl" placeholder="https://blog.partner.com/best-coffee" />
        </Field>
        <Field label="Your page it links to" htmlFor="bl-target" hint={`Leave empty for your homepage (${siteUrl}).`}>
          <Input id="bl-target" name="targetUrl" placeholder={siteUrl} />
        </Field>
        <Field label="Notes (optional)" htmlFor="bl-notes">
          <Input id="bl-notes" name="notes" maxLength={500} placeholder="Guest post, March" />
        </Field>
        <div><SubmitButton variant="outline" pendingText="Adding…">Add backlink</SubmitButton></div>
      </ActionForm>
      <ActionForm action={addBacklinks} resetOnSuccess className="flex flex-col gap-3">
        <h3 className="font-semibold">Import a list</h3>
        <Field label="CSV or one URL per line" htmlFor="bl-bulk" hint="Format: linking page, your page (second column optional). Paste an export from Search Console's Links report, Ahrefs or Semrush.">
          <Textarea id="bl-bulk" name="bulk" className="min-h-36 font-mono text-xs" placeholder={"https://a.com/post,https://you.com/page\nhttps://b.org/list"} />
        </Field>
        <div><SubmitButton variant="outline" pendingText="Importing…">Import</SubmitButton></div>
      </ActionForm>
    </div>
  );
}
