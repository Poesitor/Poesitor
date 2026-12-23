"use client";

import { useState } from "react";

const buttonClass =
  "inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied("copied");
    } catch {
      setCopied("failed");
    }
    setTimeout(() => setCopied("idle"), 2000);
  };

  const x = `https://x.com/intent/post?${new URLSearchParams({ text: title, url })}`;
  const linkedIn = `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold uppercase tracking-wider text-muted">Share</p>
      <ul className="flex flex-wrap gap-2">
        <li>
          <a href={x} target="_blank" rel="noopener noreferrer" className={buttonClass}>
            X
          </a>
        </li>
        <li>
          <a href={linkedIn} target="_blank" rel="noopener noreferrer" className={buttonClass}>
            LinkedIn
          </a>
        </li>
        <li>
          <button type="button" onClick={copy} className={buttonClass}>
            {copied === "copied" ? "Link copied" : copied === "failed" ? "Couldn't copy" : "Copy link"}
          </button>
        </li>
      </ul>
      <span className="sr-only" aria-live="polite">
        {copied === "copied" ? "Link copied to the clipboard" : ""}
      </span>
    </div>
  );
}
