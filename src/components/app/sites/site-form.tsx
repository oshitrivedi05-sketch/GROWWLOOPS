"use client";

import { Input, Textarea } from "@/components/ui";
import { Field } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { createSite, updateSite } from "@/server/actions/sites";
import { ActionForm } from "../action-form";

type SiteValues = { id: string; url: string; name: string; language: string; country: string | null; brand: { summary?: string; audience?: string } | null };

export function SiteForm({ site, redirectTo, defaultUrl }: { site?: SiteValues; redirectTo?: string; defaultUrl?: string }) {
  return (
    <ActionForm action={site ? updateSite : createSite} className="flex flex-col gap-4">
      {(state) => {
        // After a failed submit, refill each field with what was typed instead of the saved value.
        const v = state.values;
        return (
        <>
          {site && <input type="hidden" name="siteId" value={site.id} />}
          {redirectTo && <input type="hidden" name="redirectTo" value={redirectTo} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Website address" htmlFor={`url-${site?.id ?? "new"}`} error={state.fields?.url}>
              <Input id={`url-${site?.id ?? "new"}`} name="url" required placeholder="yourbusiness.com" defaultValue={v?.url ?? site?.url ?? defaultUrl} />
            </Field>
            <Field label="Brand name" htmlFor={`name-${site?.id ?? "new"}`} hint="Used to spot mentions in AI answers." error={state.fields?.name}>
              <Input id={`name-${site?.id ?? "new"}`} name="name" placeholder="Acme Coffee" defaultValue={v?.name ?? site?.name} />
            </Field>
            <Field label="Content language" htmlFor={`lang-${site?.id ?? "new"}`} hint="Two-letter code, like en or es.">
              <Input id={`lang-${site?.id ?? "new"}`} name="language" defaultValue={v?.language ?? site?.language ?? "en"} maxLength={8} />
            </Field>
            <Field label="Main country (optional)" htmlFor={`country-${site?.id ?? "new"}`} hint="Two-letter code, like US or GB.">
              <Input id={`country-${site?.id ?? "new"}`} name="country" defaultValue={v?.country ?? site?.country ?? ""} maxLength={2} />
            </Field>
          </div>
          <Field label="What the business does (optional)" htmlFor={`summary-${site?.id ?? "new"}`} hint="One or two sentences. The AI writer uses this to stay on-brand.">
            <Textarea id={`summary-${site?.id ?? "new"}`} name="summary" maxLength={1000} defaultValue={v?.summary ?? site?.brand?.summary ?? ""} placeholder="We roast specialty coffee in small batches and ship across the US." />
          </Field>
          <Field label="Who you sell to (optional)" htmlFor={`audience-${site?.id ?? "new"}`}>
            <Input id={`audience-${site?.id ?? "new"}`} name="audience" maxLength={500} defaultValue={v?.audience ?? site?.brand?.audience ?? ""} placeholder="Home baristas and small cafés" />
          </Field>
          <div>
            <SubmitButton pendingText="Saving…">{site ? "Save changes" : "Add website"}</SubmitButton>
          </div>
        </>
        );
      }}
    </ActionForm>
  );
}
