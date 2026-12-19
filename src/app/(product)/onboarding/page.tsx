import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { SiteForm } from "@/components/app/sites/site-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, PageSkeleton } from "@/components/ui";
import { normalizeUrl } from "@/lib/url";
import { requireContext } from "@/server/context";

export const metadata: Metadata = { title: "Add your website", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/onboarding">) {
  return (
    <>
      <header className="border-b bg-surface">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-6">
          <Link href="/app" aria-label="Dashboard">
            <Logo />
          </Link>
          <Link href="/app" className="text-sm font-medium text-muted-foreground hover:text-foreground">
            Skip for now
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
        <Suspense fallback={<PageSkeleton />}>
          <Onboarding searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Onboarding({ searchParams }: Pick<PageProps<"/onboarding">, "searchParams">) {
  const ctx = await requireContext("/onboarding");
  const raw = (await searchParams).site;
  const prefill = typeof raw === "string" ? (normalizeUrl(raw) ?? undefined) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm font-semibold text-muted-foreground">Welcome, {ctx.user.name.split(" ")[0]}</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
          {ctx.sites.length ? "Add another website" : "Add your website"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          GrowLoop audits it, plans keywords, writes articles and tracks how AI assistants talk about it.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Website details</CardTitle>
          <CardDescription>You can change all of this later under Websites.</CardDescription>
        </CardHeader>
        <CardContent>
          <SiteForm redirectTo="/app" defaultUrl={prefill} />
        </CardContent>
      </Card>
    </div>
  );
}
