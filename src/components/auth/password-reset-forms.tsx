"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Alert, Button, Input, Label } from "@/components/ui";
import { authClient } from "@/lib/auth-client";

export function ForgotPasswordForm({ emailEnabled, devMode }: { emailEnabled: boolean; devMode: boolean }) {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!emailEnabled && !devMode)
    return (
      <Alert tone="warning" title="Password reset by email isn't available yet">
        This site hasn&apos;t connected an email service, so we can&apos;t send reset links. Please contact support to regain access.
      </Alert>
    );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!email.includes("@")) return setError("Please enter a valid email address.");
    setPending(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setPending(false);
    if (error) return setError(error.status === 429 ? "Too many requests. Please wait a few minutes." : error.message || "Something went wrong. Please try again.");
    setSent(true);
  }

  if (sent)
    return (
      <Alert tone="success" title="Check your inbox">
        If an account exists for that email, a reset link is on its way. It works for one hour.
        {!emailEnabled && devMode && " (Development mode: the link was printed in the server console, not emailed.)"}
      </Alert>
    );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@company.com" />
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />} Send reset link
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Remembered it? <Link href="/login" className="font-semibold text-foreground hover:underline">Log in</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const linkError = params.get("error");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (linkError || !token)
    return (
      <Alert tone="danger" title="This reset link doesn't work">
        It may have expired or already been used. <Link href="/forgot-password" className="font-semibold underline">Request a new link</Link>.
      </Alert>
    );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (password.length < 8) return setError("Your password needs at least 8 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setPending(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword: password, token: token! });
    if (error) {
      setPending(false);
      return setError(error.code === "INVALID_TOKEN" ? "This reset link has expired. Request a new one." : error.message || "Something went wrong.");
    }
    router.push("/login?reset=1");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">New password</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirm">Confirm new password</Label>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" />
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />} Save new password
      </Button>
    </form>
  );
}
