"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Globe, Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import type { AuditReport } from "@/lib/audit-report";
import { normalizeUrl } from "@/lib/url";
import { AuditReportView } from "./audit-report";

type State =
  | { kind: "idle" }
  | { kind: "running"; url: string }
  | { kind: "error"; message: string }
  | { kind: "done"; report: AuditReport };

const STEPS = ["Reading robots.txt and sitemap", "Crawling your pages", "Checking links", "Scoring the results"];

/** URL form that runs a real audit through /api/audit and shows the report. */
export function AuditTool() {
  const [value, setValue] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const url = normalizeUrl(value);
    if (!url) {
      setState({ kind: "error", message: "Enter a valid website, like yourbusiness.com" });
      return;
    }
    setState({ kind: "running", url });
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || "error" in data) {
        setState({ kind: "error", message: data?.error ?? "The audit failed. Please try again." });
        return;
      }
      setState({ kind: "done", report: data as AuditReport });
    } catch {
      setState({ kind: "error", message: "We couldn't reach the server. Check your connection and try again." });
    }
  }

  const running = state.kind === "running";

  return (
    <div className="flex flex-col gap-10">
      <form onSubmit={onSubmit} noValidate className="mx-auto w-full max-w-2xl">
        <div className="flex flex-col gap-2 rounded-xl border bg-surface p-2 shadow-sm sm:flex-row">
          <label htmlFor="audit-url" className="sr-only">
            Website to audit
          </label>
          <div className="flex flex-1 items-center gap-2 px-3">
            <Globe className="size-4 text-muted-foreground" />
            <input
              id="audit-url"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="yourbusiness.com"
              className="h-11 w-full bg-transparent text-base outline-none"
              disabled={running}
              aria-invalid={state.kind === "error"}
              aria-describedby={state.kind === "error" ? "audit-error" : undefined}
            />
          </div>
          <Button type="submit" size="lg" disabled={running}>
            {running ? <Loader2 className="animate-spin" /> : null}
            {running ? "Auditing…" : "Run free audit"}
            {!running && <ArrowRight />}
          </Button>
        </div>
        {state.kind === "error" && (
          <p id="audit-error" role="alert" className="mt-2 text-sm text-danger">
            {state.message}
          </p>
        )}
      </form>

      {running && <Progress url={state.url} />}
      {state.kind === "done" && <AuditReportView report={state.report} />}
    </div>
  );
}

function Progress({ url }: { url: string }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 4000);
    return () => clearInterval(id);
  }, []);
  return (
    <div role="status" className="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
      <Loader2 className="size-8 animate-spin text-muted-foreground" />
      <p className="font-semibold">Auditing {url}</p>
      <p className="text-sm text-muted-foreground">{STEPS[step]}… This usually takes 10 to 40 seconds.</p>
    </div>
  );
}
