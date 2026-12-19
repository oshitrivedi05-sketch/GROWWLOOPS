"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Plus } from "lucide-react";
import { switchSite } from "@/server/actions/sites";

export function SiteSwitcher({ sites, currentId }: { sites: { id: string; name: string }[]; currentId: string | null }) {
  const [pending, start] = useTransition();
  if (sites.length === 0)
    return (
      <Link href="/onboarding" className="flex items-center gap-2 rounded-md border border-dashed px-3 py-2 text-sm font-medium">
        <Plus className="size-4" /> Add your website
      </Link>
    );
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="site-switcher" className="px-1 text-xs font-medium text-muted-foreground">
        Website
      </label>
      <select
        id="site-switcher"
        className="h-9 w-full rounded-md border bg-surface px-2 text-sm font-medium disabled:opacity-60"
        value={currentId ?? ""}
        disabled={pending}
        onChange={(e) => {
          const form = new FormData();
          form.set("siteId", e.target.value);
          start(() => switchSite(form));
        }}
      >
        {sites.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </div>
  );
}
