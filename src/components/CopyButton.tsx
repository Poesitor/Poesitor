"use client";

import { useState } from "react";

/**
 * Copies `text` to the clipboard and says so for two seconds. `label` is the
 * accessible name; start it with "Copy" so it matches the visible text.
 */
export default function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  };

  return (
    <>
      <button type="button" onClick={copy} aria-label={label} className={className}>
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : "Copy"}
      </button>
      <span className="sr-only" aria-live="polite">
        {state === "copied" ? "Copied to the clipboard" : ""}
      </span>
    </>
  );
}
