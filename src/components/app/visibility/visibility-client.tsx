"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Play } from "lucide-react";
import { Alert, Button, Input } from "@/components/ui";
import { Field, Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { addPrompt } from "@/server/actions/visibility";
import { ActionForm } from "../action-form";

type RunResult = { provider: string; ok: boolean; mentioned?: boolean; error?: string };

export function RunPrompts({ promptIds, label = "Run all active prompts" }: { promptIds: string[]; label?: string }) {
  const router = useRouter();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  async function run() {
    setErrors([]);
    setProgress({ done: 0, total: promptIds.length });
    const errs: string[] = [];
    for (let i = 0; i < promptIds.length; i++) {
      try {
        const res = await fetch("/api/visibility/run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ promptId: promptIds[i] }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          errs.push(data.error || `Request failed (${res.status})`);
          if (res.status === 402 || res.status === 429 || res.status === 422) break;
        } else {
          for (const r of (data.results ?? []) as RunResult[]) if (!r.ok && r.error) errs.push(`${r.provider}: ${r.error}`);
        }
      } catch {
        errs.push("Network error. Check your connection.");
        break;
      }
      setProgress({ done: i + 1, total: promptIds.length });
    }
    setErrors([...new Set(errs)]);
    setProgress(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button onClick={run} disabled={!!progress || promptIds.length === 0}>
        {progress ? <Loader2 className="animate-spin" /> : <Play />}
        {progress ? `Asking AI assistants… ${progress.done}/${progress.total}` : label}
      </Button>
      {errors.length > 0 && <Alert tone="warning" title="Some answers didn't come back">{errors.slice(0, 4).map((e) => <p key={e}>{e}</p>)}</Alert>}
    </div>
  );
}

export function AddPromptForm() {
  return (
    <ActionForm action={addPrompt} resetOnSuccess className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <Field label="Question a customer might ask an AI assistant" htmlFor="prompt-text" className="flex-1">
        <Input id="prompt-text" name="text" maxLength={400} placeholder="What's the best coffee subscription for beginners?" />
      </Field>
      <Field label="Type" htmlFor="prompt-intent" className="sm:w-40">
        <Select id="prompt-intent" name="intent" defaultValue="buying">
          <option value="buying">Buying</option>
          <option value="comparison">Comparison</option>
          <option value="learning">Learning</option>
        </Select>
      </Field>
      <SubmitButton variant="outline" pendingText="Adding…">Add prompt</SubmitButton>
    </ActionForm>
  );
}
