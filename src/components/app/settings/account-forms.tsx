"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Alert, Button, Input } from "@/components/ui";
import { Field } from "@/components/ui/select";
import { authClient } from "@/lib/auth-client";

type Status = { tone: "success" | "danger"; text: string } | null;

function useStatus() {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  return { pending, setPending, status, setStatus };
}

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const { pending, setPending, status, setStatus } = useStatus();
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get("name") ?? "").trim();
    if (!value) return setStatus({ tone: "danger", text: "Please enter your name." });
    if (value.length > 80) return setStatus({ tone: "danger", text: "Please keep your name under 80 characters." });
    setPending(true);
    const { error } = await authClient.updateUser({ name: value });
    setPending(false);
    if (error) return setStatus({ tone: "danger", text: error.message || "Couldn't save your name." });
    setStatus({ tone: "success", text: "Profile saved." });
    router.refresh();
  }
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="profile-name">
          <Input id="profile-name" name="name" defaultValue={name} autoComplete="name" />
        </Field>
        <Field label="Email" htmlFor="profile-email" hint="Your login email can't be changed here yet.">
          <Input id="profile-email" value={email} readOnly disabled />
        </Field>
      </div>
      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      <div>
        <Button type="submit" disabled={pending}>{pending && <Loader2 className="animate-spin" />} Save profile</Button>
      </div>
    </form>
  );
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const { pending, setPending, status, setStatus } = useStatus();
  if (!hasPassword)
    return <p className="text-sm text-muted-foreground">You sign in with Google, so there&apos;s no GrowLoop password to change.</p>;
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const currentPassword = String(form.get("current") ?? "");
    const newPassword = String(form.get("next") ?? "");
    if (newPassword.length < 8) return setStatus({ tone: "danger", text: "Your new password needs at least 8 characters." });
    if (newPassword !== String(form.get("confirm") ?? "")) return setStatus({ tone: "danger", text: "The new passwords don't match." });
    setPending(true);
    const { error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
    setPending(false);
    if (error)
      return setStatus({ tone: "danger", text: error.code === "INVALID_PASSWORD" ? "Your current password is wrong." : error.status === 429 ? "Too many attempts. Try again in a few minutes." : error.message || "Couldn't change your password." });
    formEl.reset();
    setStatus({ tone: "success", text: "Password changed. Other devices were signed out." });
  }
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Current password" htmlFor="pw-current">
          <Input id="pw-current" name="current" type="password" autoComplete="current-password" />
        </Field>
        <Field label="New password" htmlFor="pw-next">
          <Input id="pw-next" name="next" type="password" autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password" htmlFor="pw-confirm">
          <Input id="pw-confirm" name="confirm" type="password" autoComplete="new-password" />
        </Field>
      </div>
      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      <div>
        <Button type="submit" disabled={pending}>{pending && <Loader2 className="animate-spin" />} Change password</Button>
      </div>
    </form>
  );
}

export function DeleteAccountForm({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const { pending, setPending, status, setStatus } = useStatus();
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "DELETE")
      return setStatus({ tone: "danger", text: "Type DELETE to confirm." });
    setPending(true);
    const { error } = await authClient.deleteUser(hasPassword ? { password: String(form.get("password") ?? "") } : {});
    if (error) {
      setPending(false);
      return setStatus({ tone: "danger", text: error.code === "INVALID_PASSWORD" ? "That password is wrong." : error.message || "Couldn't delete your account." });
    }
    router.push("/?deleted=1");
    router.refresh();
  }
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        This permanently deletes your account, your workspace and every website, article, keyword and report in it. An active subscription should be cancelled on the Billing page first.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {hasPassword && (
          <Field label="Your password" htmlFor="del-password">
            <Input id="del-password" name="password" type="password" autoComplete="current-password" />
          </Field>
        )}
        <Field label="Type DELETE to confirm" htmlFor="del-confirm">
          <Input id="del-confirm" name="confirm" autoComplete="off" />
        </Field>
      </div>
      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      <div>
        <Button type="submit" variant="danger" disabled={pending}>{pending && <Loader2 className="animate-spin" />} Delete my account</Button>
      </div>
    </form>
  );
}
