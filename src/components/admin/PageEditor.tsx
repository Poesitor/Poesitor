"use client";

import { useEffect, useState } from "react";
import { type PageKey, savePageAction } from "@/app/admin/_actions/pages";
import type { DocNode } from "@/lib/doc/types";
import RichEditor from "./editor/RichEditor";

/** Edits an About or Work with me page. Saves only when asked, since these pages are always live. */
export default function PageEditor({ pageKey, initial, label }: { pageKey: PageKey; initial: DocNode; label: string }) {
  const [content, setContent] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = async () => {
    setSaving(true);
    try {
      const result = await savePageAction(pageKey, content);
      if (result.ok) {
        setDirty(false);
        setMessage({ ok: true, text: "Saved. The page is updated." });
      } else {
        setMessage({ ok: false, text: result.error });
      }
    } catch {
      setMessage({ ok: false, text: "Couldn't save. Check your connection and try again." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="flex flex-col gap-4"
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === "s") {
          event.preventDefault();
          if (!saving) void save();
        }
      }}
    >
      <RichEditor
        initialContent={initial}
        label={label}
        placeholder="Write the page…"
        onChange={(doc) => {
          setContent(doc);
          setDirty(true);
          setMessage(null);
        }}
      />
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-border bg-background py-3">
        <button type="button" className="admin-button admin-button-primary" disabled={saving || !dirty} onClick={save}>
          {saving ? "Saving…" : dirty ? "Save page" : "Saved"}
        </button>
        <a href={`/${pageKey}`} target="_blank" className="admin-button">
          View page
        </a>
        {message && (
          <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-sm text-muted" : "text-sm text-red-700 dark:text-red-400"}>
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
