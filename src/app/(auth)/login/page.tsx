import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/marketing/placeholder-page";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

// Replaced by real authentication in Phase 2.
export default function Page() {
  return <PlaceholderPage showLogo title="Log in" body="Accounts arrive in the next build phase." />;
}
