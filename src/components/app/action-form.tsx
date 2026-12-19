"use client";

import { useActionState, useCallback, useEffect, useRef } from "react";
import { Alert } from "@/components/ui";
import type { ActionState } from "@/server/actions/state";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

/**
 * A <form> wired to a server action with a success / error message underneath.
 * Children can be a function that receives the state (for per-field errors).
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
  successMessage = true,
}: {
  action: Action;
  children: React.ReactNode | ((state: ActionState) => React.ReactNode);
  className?: string;
  resetOnSuccess?: boolean;
  successMessage?: boolean;
}) {
  // React resets a form after its action runs, which would wipe what the person typed when the
  // action fails. Keep the submitted text in state so fields can use it as their defaultValue.
  const run = useCallback<Action>(
    async (prev, form) => {
      const next = await action(prev, form);
      if (next.ok) return next;
      const values: Record<string, string> = {};
      for (const [k, v] of form.entries()) if (typeof v === "string") values[k] = v;
      return { ...next, values };
    },
    [action],
  );
  const [state, formAction] = useActionState(run, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className} noValidate>
      {typeof children === "function" ? children(state) : children}
      {state.error && <Alert tone="danger" className="mt-3">{state.error}</Alert>}
      {state.ok && state.message && successMessage && <Alert tone="success" className="mt-3">{state.message}</Alert>}
    </form>
  );
}
