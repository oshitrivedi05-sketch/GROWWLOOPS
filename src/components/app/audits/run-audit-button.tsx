"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Play } from "lucide-react";
import { Alert, Button } from "@/components/ui";

export function RunAuditButton({ siteId, label = "Run audit now" }: { siteId: string; label?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/audits", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ siteId }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "The audit failed. Please try again.");
      router.push(`/app/audits/${data.id}`);
    } catch (err) {
      setError((err as Error).message);
      setPending(false);
    }
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <Button onClick={run} disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <Play />}
        {pending ? "Auditing (10-40 seconds)…" : label}
      </Button>
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  );
}
