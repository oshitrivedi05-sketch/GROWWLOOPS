"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Globe } from "lucide-react";
import { Button } from "@/components/ui";
import { normalizeUrl } from "@/lib/url";

/** Hero form: takes a website and hands it to sign-up/onboarding. */
export function UrlForm({ cta = "Analyze my site" }: { cta?: string }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const url = normalizeUrl(value);
    if (!url) {
      setError("Enter a valid website, like yourbusiness.com");
      return;
    }
    setError(null);
    router.push(`/signup?site=${encodeURIComponent(url)}`);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="w-full max-w-xl">
      <div className="flex flex-col gap-2 rounded-xl border bg-surface p-2 shadow-sm sm:flex-row">
        <label htmlFor="hero-url" className="sr-only">Your website</label>
        <div className="flex flex-1 items-center gap-2 px-3">
          <Globe className="size-4 text-muted-foreground" />
          <input
            id="hero-url"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="yourbusiness.com"
            className="h-11 w-full bg-transparent text-base outline-none"
            aria-invalid={!!error}
            aria-describedby={error ? "hero-url-error" : undefined}
          />
        </div>
        <Button type="submit" size="lg">
          {cta} <ArrowRight />
        </Button>
      </div>
      {error && (
        <p id="hero-url-error" role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
