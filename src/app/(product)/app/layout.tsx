import Link from "next/link";
import { Suspense } from "react";
import { Sidebar } from "@/components/app/sidebar";
import { SiteSwitcher } from "@/components/app/site-switcher";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Badge, PageSkeleton } from "@/components/ui";
import { PLAN_NAMES } from "@/lib/pricing";
import { requireContext } from "@/server/context";
import { trialDaysLeft } from "@/server/services/workspaces";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col lg:flex-row">
      <Suspense fallback={<div className="hidden w-64 shrink-0 border-r bg-surface lg:block" />}>
        <Shell />
      </Suspense>
      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </main>
    </div>
  );
}

async function Shell() {
  const ctx = await requireContext("/app");
  const days = trialDaysLeft(ctx.workspace.trialEndsAt);
  return (
    <Sidebar
      top={<SiteSwitcher sites={ctx.sites.map((s) => ({ id: s.id, name: s.name }))} currentId={ctx.site?.id ?? null} />}
      bottom={
        <div className="flex flex-col gap-3 border-t pt-4">
          <Link href="/app/billing" className="flex items-center justify-between rounded-md px-1 text-sm">
            <span className="font-medium">{PLAN_NAMES[ctx.plan]}</span>
            {ctx.plan === "trial" ? <Badge tone="accent">{days} days left</Badge> : ctx.plan === "free" ? <Badge tone="warning">Upgrade</Badge> : null}
          </Link>
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{ctx.user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{ctx.user.email}</p>
            </div>
            <SignOutButton />
          </div>
        </div>
      }
    />
  );
}
