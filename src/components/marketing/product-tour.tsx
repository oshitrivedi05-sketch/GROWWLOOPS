"use client";

import { useState } from "react";
import { Bot, FileText, Link2, Search, Wrench } from "lucide-react";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Tabbed tour of the product. Every panel is drawn in code with sample data. */
const tabs = [
  { id: "content", label: "Blog content", icon: FileText },
  { id: "keywords", label: "Keywords", icon: Search },
  { id: "technical", label: "Technical SEO", icon: Wrench },
  { id: "backlinks", label: "Backlinks", icon: Link2 },
  { id: "ai", label: "AI tracking", icon: Bot },
] as const;

type TabId = (typeof tabs)[number]["id"];

function ContentPanel() {
  const days = [
    ["Mon", "Best invoicing tools for freelance designers", "Published", "success"],
    ["Tue", "How to price a website redesign in 2027", "Scheduled", "info"],
    ["Wed", "Retainer vs project pricing: which wins?", "Draft", "neutral"],
    ["Thu", "Client onboarding checklist for small studios", "Planned", "neutral"],
  ] as const;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">30-day content plan · auto-publishing to WordPress</p>
      {days.map(([d, t, s, tone]) => (
        <div key={t} className="flex items-center gap-4 rounded-lg border bg-surface p-3">
          <span className="w-10 font-mono text-xs text-muted-foreground">{d}</span>
          <span className="flex-1 truncate text-sm font-medium">{t}</span>
          <Badge tone={tone}>{s}</Badge>
        </div>
      ))}
    </div>
  );
}

function KeywordsPanel() {
  const rows = [
    ["invoicing app for freelancers", "2.4k", 28, 4],
    ["how to price web design", "1.9k", 34, 7],
    ["design retainer template", "880", 19, 12],
    ["client onboarding checklist", "1.1k", 22, 3],
  ] as const;
  return (
    <div className="overflow-x-auto rounded-lg border bg-surface">
      <table className="w-full min-w-[440px] text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th className="p-3 font-medium">Keyword</th>
            <th className="p-3 font-medium">Volume</th>
            <th className="p-3 font-medium">Difficulty</th>
            <th className="p-3 font-medium">Position</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, v, kd, pos]) => (
            <tr key={k} className="border-b last:border-0">
              <td className="p-3 font-medium">{k}</td>
              <td className="p-3">{v}</td>
              <td className="p-3">
                <Badge tone={kd < 25 ? "success" : "warning"}>{kd}</Badge>
              </td>
              <td className="p-3 font-mono">#{pos}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TechnicalPanel() {
  const issues = [
    ["Missing llms.txt", "high"],
    ["3 pages without a meta description", "medium"],
    ["Images missing alt text", "low"],
  ] as const;
  return (
    <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
      <div className="flex flex-col items-center justify-center rounded-lg border bg-surface p-5">
        <p className="font-display text-5xl font-extrabold">78</p>
        <p className="text-xs text-muted-foreground">Health score</p>
        <Badge tone="success" className="mt-2">Good</Badge>
      </div>
      <div className="space-y-2">
        {issues.map(([t, sev]) => (
          <div key={t} className="flex items-center justify-between gap-3 rounded-lg border bg-surface p-3 text-sm">
            {t}
            <Badge tone={sev === "high" ? "danger" : sev === "medium" ? "warning" : "neutral"}>{sev}</Badge>
          </div>
        ))}
      </div>
    </div>
  );
}

function BacklinksPanel() {
  const links = [
    ["designweekly.example", 61, "New"],
    ["freelance-hub.example", 47, "New"],
    ["studio-notes.example", 38, "Active"],
    ["old-directory.example", 9, "Lost"],
  ] as const;
  return (
    <div className="space-y-2">
      {links.map(([d, dr, s]) => (
        <div key={d} className="flex items-center gap-4 rounded-lg border bg-surface p-3 text-sm">
          <span className="flex-1 truncate font-medium">{d}</span>
          <span className="font-mono text-xs text-muted-foreground">DR {dr}</span>
          <Badge tone={s === "Lost" ? "danger" : s === "New" ? "success" : "neutral"}>{s}</Badge>
        </div>
      ))}
    </div>
  );
}

function AiPanel() {
  const models = [
    ["ChatGPT", true],
    ["Claude", true],
    ["Gemini", false],
    ["Perplexity", true],
  ] as const;
  return (
    <div className="rounded-lg border bg-surface p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">Tracked prompt</p>
      <p className="mt-1 font-semibold">&ldquo;Best invoicing app for a freelance designer?&rdquo;</p>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {models.map(([m, yes]) => (
          <div key={m} className="rounded-md border p-3 text-center text-sm">
            <p className="font-medium">{m}</p>
            <Badge tone={yes ? "success" : "neutral"} className="mt-2">
              {yes ? "Mentions you" : "Not yet"}
            </Badge>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Visibility score: <strong className="text-foreground">75%</strong></p>
    </div>
  );
}

const panels: Record<TabId, () => React.JSX.Element> = {
  content: ContentPanel,
  keywords: KeywordsPanel,
  technical: TechnicalPanel,
  backlinks: BacklinksPanel,
  ai: AiPanel,
};

export function ProductTour() {
  const [active, setActive] = useState<TabId>("content");
  const Panel = panels[active];
  return (
    <div className="mx-auto w-full max-w-5xl">
      <div role="tablist" aria-label="Product tour" className="flex flex-wrap justify-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={active === t.id}
            aria-controls="tour-panel"
            onClick={() => setActive(t.id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              active === t.id ? "border-ink bg-ink text-white" : "bg-surface text-muted-foreground hover:text-foreground",
            )}
          >
            <t.icon className="size-4" /> {t.label}
          </button>
        ))}
      </div>
      <div
        id="tour-panel"
        role="tabpanel"
        aria-labelledby={`tab-${active}`}
        className="mt-6 rounded-2xl border bg-surface-muted p-4 shadow-xl sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-red-300" />
          <span className="size-2.5 rounded-full bg-amber-300" />
          <span className="size-2.5 rounded-full bg-green-300" />
        </div>
        <Panel />
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">Illustration with sample data.</p>
    </div>
  );
}
