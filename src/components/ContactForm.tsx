"use client";

import { useActionState } from "react";
import { sendMessageAction } from "@/app/(site)/work-with-me/actions";
import { CONTACT_KINDS, type ContactState } from "@/lib/contact-form";

const fieldClass =
  "w-full rounded-md border border-border bg-transparent px-3 py-2 text-base outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent";

export default function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessageAction, { status: "idle" });

  if (state.status === "sent") {
    return (
      <div role="status" className="rounded-lg border border-border p-5">
        <p className="font-semibold">Thanks, your message is on its way.</p>
        <p className="mt-1 text-muted">I read every message and reply to the email address you gave.</p>
      </div>
    );
  }

  // After an error, React resets the form, so the fields refill from what was sent.
  const values = state.status === "error" ? state.values : undefined;

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Your name</span>
          <input name="name" required maxLength={100} autoComplete="name" defaultValue={values?.name} className={fieldClass} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Your email</span>
          <input
            name="email"
            type="email"
            required
            maxLength={200}
            autoComplete="email"
            defaultValue={values?.email}
            className={fieldClass}
          />
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">What is it about?</span>
        <select name="kind" required defaultValue={values?.kind ?? ""} className={fieldClass}>
          <option value="" disabled>
            Choose one
          </option>
          {Object.entries(CONTACT_KINDS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Message</span>
        <textarea
          name="body"
          required
          minLength={20}
          maxLength={5000}
          rows={7}
          defaultValue={values?.body}
          className={fieldClass}
        />
      </label>
      {/* A field people never see. Bots fill it in. */}
      <div className="hidden" aria-hidden="true">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {state.status === "error" && (
        <p role="alert" className="text-red-700 dark:text-red-400">
          {state.message}
        </p>
      )}
      <div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center rounded-md bg-foreground px-5 font-semibold text-background hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send message"}
        </button>
      </div>
    </form>
  );
}
