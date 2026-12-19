"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { afterSignupPath, safeNext } from "@/lib/redirects";
import { domainOf } from "@/lib/url";

type Mode = "signup" | "login";

/** Email + password form for both sign-up and log-in, with optional Google button. */
export function AuthForm({ mode, googleEnabled }: { mode: Mode; googleEnabled: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const site = params.get("site");
  const destination = mode === "signup" ? afterSignupPath(site) : safeNext(params.get("next"));

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();

    if (mode === "signup" && !name) return setError("Please enter your name.");
    if (!email.includes("@")) return setError("Please enter a valid email address.");
    if (password.length < 8) return setError("Your password needs at least 8 characters.");

    setPending(true);
    setError(null);
    const { error } =
      mode === "signup"
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });
    if (error) {
      setPending(false);
      setError(friendlyError(error, mode));
      return;
    }
    router.push(destination);
    router.refresh();
  }

  async function onGoogle() {
    setPending(true);
    await authClient.signIn.social({ provider: "google", callbackURL: destination });
  }

  const otherHref =
    mode === "signup"
      ? "/login"
      : `/signup${site ? `?site=${encodeURIComponent(site)}` : ""}`;

  return (
    <div className="w-full max-w-sm">
      {mode === "login" && params.get("reset") === "1" && (
        <p role="status" className="mb-5 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-900">
          Your password was changed. Log in with the new one.
        </p>
      )}
      {mode === "signup" && site && (
        <p className="mb-5 rounded-lg bg-surface-muted px-4 py-3 text-sm">
          We will set up <span className="font-semibold">{domainOf(site)}</span> right after you sign up.
        </p>
      )}

      {googleEnabled && (
        <>
          <Button type="button" variant="outline" size="lg" className="w-full" onClick={onGoogle} disabled={pending}>
            <GoogleMark /> Continue with Google
          </Button>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {mode === "signup" && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Your name</Label>
            <Input id="name" name="name" autoComplete="name" placeholder="Alex Rivera" />
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Work email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@company.com" />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            {mode === "login" && (
              <Link href="/forgot-password" className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                Forgot password?
              </Link>
            )}
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          {mode === "signup" ? "Start 7-day trial" : "Log in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {mode === "signup" ? "Already have an account? " : "New to GrowLoop? "}
        <Link href={otherHref} className="font-semibold text-foreground underline-offset-4 hover:underline">
          {mode === "signup" ? "Log in" : "Start a free trial"}
        </Link>
      </p>
    </div>
  );
}

function friendlyError(error: { status?: number; code?: string; message?: string }, mode: Mode) {
  if (error.code === "USER_ALREADY_EXISTS" || error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL")
    return "An account with this email already exists. Try logging in.";
  if (mode === "login" && (error.status === 401 || error.code === "INVALID_EMAIL_OR_PASSWORD"))
    return "That email and password don't match.";
  if (error.status === 429) return "Too many attempts. Please wait a minute and try again.";
  if (error.code === "PASSWORD_TOO_SHORT") return "Your password needs at least 8 characters.";
  if (error.code === "PASSWORD_TOO_LONG") return "Please use a password under 128 characters.";
  if (error.code === "INVALID_EMAIL") return "Please enter a valid email address.";
  return error.message || "Something went wrong. Please try again.";
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8Z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.7-2.8Z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4Z" />
    </svg>
  );
}
