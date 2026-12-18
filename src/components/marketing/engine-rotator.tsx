"use client";

import { useEffect, useState } from "react";
import { engines } from "@/lib/engines";

/** Cycles through engine names in the hero headline. Respects reduced-motion. */
export function EngineRotator({ interval = 2200 }: { interval?: number }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % engines.length), interval);
    return () => clearInterval(t);
  }, [interval]);

  const e = engines[i];
  return (
    <span className="inline-flex items-center gap-3 rounded-2xl border bg-surface px-4 py-1 shadow-sm sm:px-5">
      <span aria-hidden="true" className="size-3 rounded-full sm:size-4" style={{ background: e.color }} />
      <span key={e.name} data-testid="engine-name" className="animate-[fade-up_400ms_ease-out]">
        {e.name}
      </span>
    </span>
  );
}
