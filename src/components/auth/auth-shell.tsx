import Link from "next/link";
import { Suspense } from "react";
import { Check } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { TRIAL_DAYS } from "@/lib/pricing";
import { googleAuthEnabled } from "@/server/auth/providers";
import { AuthForm } from "./auth-form";

const points = [
  "Articles written and scheduled for your site",
  "Keyword and AI search tracking in one place",
  `${TRIAL_DAYS} days free, cancel any time`,
];

/** Two-column auth layout: form on the left, a short value panel on the right (desktop only). */
export function AuthShell({ mode }: { mode: "signup" | "login" }) {
  const title = mode === "signup" ? "Start your free trial" : "Welcome back";
  const subtitle =
    mode === "signup" ? "Create your account in under a minute." : "Log in to your GrowLoop workspace.";

  return (
    <div className="grid min-h-screen flex-1 lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <Link href="/" aria-label="Home" className="w-fit">
          <Logo />
        </Link>
        <div className="flex flex-1 flex-col items-center justify-center py-12">
          <div className="mb-8 w-full max-w-sm">
            <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
            <p className="mt-2 text-muted-foreground">{subtitle}</p>
          </div>
          <Suspense fallback={<div className="h-80 w-full max-w-sm" />}>
            <AuthForm mode={mode} googleEnabled={googleAuthEnabled()} />
          </Suspense>
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 size-96 rounded-full bg-gradient-to-br from-accent to-violet opacity-40 blur-3xl"
        />
        <p className="relative text-sm font-semibold uppercase tracking-widest text-white/60">GrowLoop</p>
        <p className="relative mt-4 max-w-md text-3xl font-bold leading-tight">
          Grow organic traffic from Google and AI search, without hiring an agency.
        </p>
        <ul className="relative mt-8 flex flex-col gap-3">
          {points.map((p) => (
            <li key={p} className="flex items-center gap-3 text-white/80">
              <span className="flex size-6 items-center justify-center rounded-full bg-white/10">
                <Check className="size-3.5" />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
