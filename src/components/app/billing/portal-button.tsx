"use client";

import { ActionForm } from "@/components/app/action-form";
import { SubmitButton } from "@/components/ui/submit-button";
import { openBillingPortal } from "@/server/actions/billing";

export function PortalButton() {
  return (
    <ActionForm action={openBillingPortal}>
      <SubmitButton pendingText="Opening Stripe…">Manage subscription</SubmitButton>
    </ActionForm>
  );
}
