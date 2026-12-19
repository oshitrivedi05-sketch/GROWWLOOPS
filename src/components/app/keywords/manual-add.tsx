"use client";

import { Textarea, Input } from "@/components/ui";
import { Field } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { addKeywordsManually } from "@/server/actions/keywords";
import { ActionForm } from "../action-form";

export function ManualAdd() {
  return (
    <ActionForm action={addKeywordsManually} resetOnSuccess className="flex flex-col gap-3">
      <Field label="Keywords" htmlFor="phrases" hint="One per line or comma separated, up to 200 at a time.">
        <Textarea id="phrases" name="phrases" placeholder={"cold brew ratio\nhow to store coffee beans"} maxLength={5000} />
      </Field>
      <Field label="Group (optional)" htmlFor="manual-cluster">
        <Input id="manual-cluster" name="cluster" maxLength={60} />
      </Field>
      <div><SubmitButton variant="outline" pendingText="Adding…">Add keywords</SubmitButton></div>
    </ActionForm>
  );
}
