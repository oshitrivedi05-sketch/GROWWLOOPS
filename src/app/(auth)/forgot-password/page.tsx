import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/password-reset-forms";
import { SimpleAuthPage } from "@/components/auth/simple-auth-page";
import { services } from "@/server/config";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function Page() {
  return (
    <SimpleAuthPage title="Forgot your password?" subtitle="Enter your email and we'll send you a link to choose a new one.">
      <ForgotPasswordForm emailEnabled={services().email} devMode={process.env.NODE_ENV !== "production"} />
    </SimpleAuthPage>
  );
}
