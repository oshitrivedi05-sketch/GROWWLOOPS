import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/marketing/placeholder-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Page() {
  return <PlaceholderPage title="Privacy policy" body="Placeholder. Replace with your own policy, reviewed by a lawyer, before launch." />;
}
