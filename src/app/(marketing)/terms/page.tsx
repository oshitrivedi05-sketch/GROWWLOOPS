import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/marketing/placeholder-page";

export const metadata: Metadata = { title: "Terms of service" };

export default function Page() {
  return <PlaceholderPage title="Terms of service" body="Placeholder. Replace with your own terms, reviewed by a lawyer, before launch." />;
}
