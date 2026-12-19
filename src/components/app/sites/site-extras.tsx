"use client";

import { X } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { addCompetitor, deleteSite, removeCompetitor } from "@/server/actions/sites";
import { ActionForm } from "../action-form";

export function CompetitorList({ siteId, competitors }: { siteId: string; competitors: { id: string; domain: string }[] }) {
  return (
    <div className="flex flex-col gap-3">
      {competitors.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {competitors.map((c) => (
            <li key={c.id} className="flex items-center gap-1 rounded-full border bg-surface-muted py-1 pl-3 pr-1 text-sm">
              {c.domain}
              <form action={removeCompetitor}>
                <input type="hidden" name="siteId" value={siteId} />
                <input type="hidden" name="competitorId" value={c.id} />
                <Button type="submit" variant="ghost" size="sm" className="h-6 w-6 rounded-full p-0" aria-label={`Remove ${c.domain}`}>
                  <X />
                </Button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No competitors yet. AI visibility reports compare you against these.</p>
      )}
      <ActionForm action={addCompetitor} resetOnSuccess className="flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="siteId" value={siteId} />
        <label htmlFor={`comp-${siteId}`} className="sr-only">Competitor domain</label>
        <Input id={`comp-${siteId}`} name="domain" placeholder="competitor.com" className="sm:max-w-xs" />
        <SubmitButton variant="outline" pendingText="Adding…">Add competitor</SubmitButton>
      </ActionForm>
    </div>
  );
}

export function DeleteSiteForm({ siteId, domain }: { siteId: string; domain: string }) {
  return (
    <ActionForm action={deleteSite} className="flex flex-col gap-2">
      <input type="hidden" name="siteId" value={siteId} />
      <label htmlFor={`confirm-${siteId}`} className="text-sm">
        Type <span className="font-semibold">{domain}</span> to delete this website and everything saved for it.
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input id={`confirm-${siteId}`} name="confirm" autoComplete="off" className="sm:max-w-xs" />
        <SubmitButton variant="danger" pendingText="Deleting…">Delete website</SubmitButton>
      </div>
    </ActionForm>
  );
}
