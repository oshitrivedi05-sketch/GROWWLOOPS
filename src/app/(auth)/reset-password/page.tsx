import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/password-reset-forms";
import { SimpleAuthPage } from "@/components/auth/simple-auth-page";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function Page() {
  return (
    <SimpleAuthPage title="Choose a new password" subtitle="Pick something you haven't used before.">
      <Suspense fallback={<div className="h-48" />}>
        <ResetPasswordForm />
      </Suspense>
    </SimpleAuthPage>
  );
}
