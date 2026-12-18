import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/marketing/placeholder-page";

export const metadata: Metadata = { title: "Start your free trial", robots: { index: false } };

// Replaced by real sign-up and onboarding in Phase 2.
export default function Page() {
  return <PlaceholderPage showLogo title="Start your free trial" body="Accounts arrive in the next build phase." />;
}
