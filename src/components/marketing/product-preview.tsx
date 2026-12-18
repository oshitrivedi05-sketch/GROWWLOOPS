import { Sparkles, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui";

/** Illustrative dashboard preview for the hero. Sample data, drawn in code. */
const points = [12, 14, 13, 18, 17, 22, 26, 25, 31, 35, 38, 44];

function Sparkline() {
  const max = Math.max(...points);
  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${(i / (points.length - 1)) * 300} ${100 - (p / max) * 90}`)
    .join(" ");
  return (
    <svg viewBox="0 0 300 100" className="h-28 w-full" aria-hidden="true">
      <defs>
        <linearGradient id="spark" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.25" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L 300 100 L 0 100 Z`} fill="url(#spark)" />
      <path d={d} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

const assistants = [
  { name: "ChatGPT", mentioned: true },
  { name: "Gemini", mentioned: true },
  { name: "Claude", mentioned: false },
  { name: "Perplexity", mentioned: true },
];

export function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-5xl">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-primary-soft via-transparent to-accent-soft blur-2xl" />
      <div className="overflow-hidden rounded-xl border bg-surface p-4 shadow-xl sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-red-300" />
          <span className="size-2.5 rounded-full bg-amber-300" />
          <span className="size-2.5 rounded-full bg-green-300" />
          <span className="ml-3 text-xs text-muted-foreground">app / overview</span>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 [&>*]:min-w-0">
          <div className="rounded-lg border p-4 md:col-span-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Organic clicks</p>
              <Badge tone="success"><TrendingUp className="size-3" /> +126%</Badge>
            </div>
            <p className="mt-1 font-display text-3xl font-bold">4.4k</p>
            <Sparkline />
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-sm font-semibold">AI answers mentioning you</p>
            <ul className="mt-3 space-y-2.5">
              {assistants.map((a) => (
                <li key={a.name} className="flex items-center justify-between text-sm">
                  {a.name}
                  <Badge tone={a.mentioned ? "primary" : "neutral"}>
                    {a.mentioned ? "Mentioned" : "Not yet"}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-sm font-semibold">Site health</p>
            <p className="mt-1 font-display text-3xl font-bold">86<span className="text-base text-muted-foreground">/100</span></p>
            <div className="mt-3 h-2 rounded-full bg-surface-muted">
              <div className="h-2 w-[86%] rounded-full bg-primary" />
            </div>
          </div>
          <div className="rounded-lg border p-4 md:col-span-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="size-4 text-accent" /> Next articles
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex justify-between gap-3"><span className="truncate">How to choose a bookkeeping service for a small agency</span><Badge tone="info">Tomorrow</Badge></li>
              <li className="flex justify-between gap-3"><span className="truncate">Bookkeeping vs accounting: what a growing studio needs</span><Badge tone="neutral">Thu</Badge></li>
            </ul>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">Illustration with sample data.</p>
    </div>
  );
}
