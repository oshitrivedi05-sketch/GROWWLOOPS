import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = { title: "Start your free trial", robots: { index: false } };

export default function Page() {
  return <AuthShell mode="signup" />;
}
