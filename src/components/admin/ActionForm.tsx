"use client";

import { type ReactNode, useActionState } from "react";
import type { FormState } from "@/lib/admin/form-state";

type Props = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children: ReactNode;
  submitLabel: string;
  className?: string;
  /** Ask before submitting, for actions that can't be undone. */
  confirm?: string;
  tone?: "primary" | "danger" | "plain";
};

/** A form for a server action that shows the action's error or success message. */
export default function ActionForm({ action, children, submitLabel, className, confirm, tone = "primary" }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const buttonClass =
    tone === "primary" ? "admin-button admin-button-primary" : tone === "danger" ? "admin-button admin-button-danger" : "admin-button";

  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={buttonClass} disabled={pending}>
          {pending ? "Working…" : submitLabel}
        </button>
        {state && (
          <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm text-muted" : "text-sm text-red-700 dark:text-red-400"}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
