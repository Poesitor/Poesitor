"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { copilotAction } from "@/app/admin/_actions/copilot";
import {
  deletePostAction,
  type PostActionResult,
  publishPostAction,
  savePostAction,
  schedulePostAction,
  unpublishPostAction,
} from "@/app/admin/_actions/posts";
import type { EditorPost } from "@/lib/admin/editor-post";
import type { CopilotKind, CopilotSuggestion } from "@/lib/copilot";
import { slugify } from "@/lib/doc/text";
import type { DocNode } from "@/lib/doc/types";
import RichEditor from "./editor/RichEditor";
import LocalTime, { useHydrated } from "./LocalTime";

type TopicOption = { id: number; slug: string; name: string };
type SaveState = { kind: "idle" } | { kind: "saving" } | { kind: "saved"; at: Date } | { kind: "error"; message: string };

const AUTOSAVE_MS = 2500;

/** Tomorrow at this time, as a datetime-local value in the browser's timezone. */
function defaultScheduleValue(): string {
  return localInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000));
}

function localInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function PostEditor({
  initial,
  topics,
  siteUrl,
}: {
  initial: EditorPost;
  topics: TopicOption[];
  siteUrl: string;
}) {
  const [post, setPost] = useState(initial);
  const [title, setTitle] = useState(initial.title);
  const [topicId, setTopicId] = useState(initial.topicId);
  const [excerpt, setExcerpt] = useState(initial.excerpt);
  const [tagsText, setTagsText] = useState(initial.tags.join(", "));
  const [content, setContent] = useState<DocNode>(initial.content);
  const isPlaceholderSlug = initial.slug.startsWith("draft-");
  const [slugMode, setSlugMode] = useState<"auto" | "manual">(
    !initial.publishedAt && (isPlaceholderSlug || initial.slug === slugify(initial.title)) ? "auto" : "manual",
  );
  const [manualSlug, setManualSlug] = useState(isPlaceholderSlug ? "" : initial.slug);
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  // Empty until the browser has hydrated: the default is in the author's timezone, which the server doesn't know.
  const [scheduleAt, setScheduleAt] = useState("");
  const hydrated = useHydrated();
  const scheduleValue = scheduleAt || (hydrated ? defaultScheduleValue() : "");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const version = useRef(0);
  const saving = useRef<Promise<boolean> | null>(null);

  const slug = slugMode === "auto" ? slugify(title) || post.slug : manualSlug;
  const topic = topics.find((candidate) => candidate.id === topicId);
  const tags = tagsText.split(",").map((tag) => tag.trim()).filter(Boolean);
  const livePath = `/${topic?.slug ?? post.topicSlug}/${slug}`;
  const isLive = post.status === "published";

  const touch = () => {
    version.current += 1;
    setDirty(true);
  };

  const applyResult = (result: PostActionResult): boolean => {
    if (!result.ok) {
      setMessage({ tone: "error", text: result.error });
      return false;
    }
    setPost(result.post);
    return true;
  };

  const save = useCallback(async (): Promise<boolean> => {
    // One save at a time; a change made during a save triggers another.
    if (saving.current) await saving.current;
    const startedAt = version.current;
    const run = (async () => {
      setSaveState({ kind: "saving" });
      const result = await savePostAction(post.id, { title, slug, topicId, excerpt, tags, content });
      if (!result.ok) {
        setSaveState({ kind: "error", message: result.error });
        return false;
      }
      setPost(result.post);
      if (version.current === startedAt) setDirty(false);
      setSaveState({ kind: "saved", at: new Date() });
      return true;
    })();
    saving.current = run;
    try {
      return await run;
    } finally {
      saving.current = null;
    }
  }, [post.id, title, slug, topicId, excerpt, tags, content]);

  // Drafts save themselves. A live post only changes when you press Update.
  useEffect(() => {
    if (!dirty || isLive) return;
    const timer = setTimeout(() => void save(), AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [dirty, isLive, save]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  const act = async (label: string, action: () => Promise<PostActionResult>, success: string) => {
    setBusy(label);
    setMessage(null);
    try {
      if (dirty && !(await save())) return;
      if (applyResult(await action())) setMessage({ tone: "info", text: success });
    } finally {
      setBusy(null);
    }
  };

  const publish = () => act("publish", () => publishPostAction(post.id), "Published. It's live now.");
  const schedule = () => {
    const at = new Date(scheduleValue);
    if (Number.isNaN(at.getTime())) {
      setMessage({ tone: "error", text: "Pick a date and time to schedule it for." });
      return;
    }
    return act("schedule", () => schedulePostAction(post.id, at.toISOString()), `Scheduled for ${at.toLocaleString()}.`);
  };
  const unpublish = () => {
    if (!window.confirm("Take this post off the site? Its link will stop working until you publish it again.")) return;
    return act("unpublish", () => unpublishPostAction(post.id), "Unpublished. It's a draft again.");
  };
  const remove = async () => {
    if (!window.confirm("Delete this post for good? This can't be undone.")) return;
    setBusy("delete");
    await deletePostAction(post.id);
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="sticky top-0 z-10 -mx-5 flex flex-wrap items-center gap-3 border-b border-border bg-background/95 px-5 py-3 backdrop-blur">
        <Link href="/admin" className="text-sm font-medium hover:underline">
          ← All posts
        </Link>
        <StatusPill status={post.status} publishAt={post.publishAt} />
        <span className="text-sm text-muted" role="status">
          {saveState.kind === "saving"
            ? "Saving…"
            : saveState.kind === "error"
              ? `Not saved: ${saveState.message}`
              : dirty
                ? isLive
                  ? "Unsaved changes: press Update to publish them"
                  : "Unsaved changes"
                : saveState.kind === "saved"
                  ? `Saved ${saveState.at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : ""}
        </span>
        <span className="ml-auto flex gap-2">
          <Link href={`/admin/posts/${post.id}/preview`} className="admin-button" target="_blank">
            Preview
          </Link>
          {isLive ? (
            <button type="button" className="admin-button admin-button-primary" onClick={() => void save()} disabled={!dirty || busy !== null}>
              Update
            </button>
          ) : (
            <button type="button" className="admin-button" onClick={() => void save()} disabled={busy !== null}>
              Save
            </button>
          )}
        </span>
      </div>

      {message && (
        <p role="alert" className={message.tone === "error" ? "admin-alert admin-alert-error" : "admin-alert"}>
          {message.text}
        </p>
      )}

      <label className="flex flex-col gap-1">
        <span className="sr-only">Title</span>
        <textarea
          value={title}
          rows={1}
          onChange={(event) => {
            setTitle(event.target.value.replace(/\n/g, " "));
            touch();
          }}
          placeholder="Title"
          className="field-sizing-content resize-none bg-transparent text-3xl font-bold leading-tight tracking-tight outline-none placeholder:text-muted sm:text-4xl"
        />
      </label>

      <RichEditor
        label="Post body"
        initialContent={initial.content}
        onChange={(doc) => {
          setContent(doc);
          touch();
        }}
      />

      <section className="admin-panel" aria-labelledby="settings-heading">
        <h2 id="settings-heading" className="admin-panel-title">
          Post settings
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="admin-field">
            <span>Topic</span>
            <select
              value={topicId}
              onChange={(event) => {
                setTopicId(Number(event.target.value));
                touch();
              }}
            >
              {topics.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </label>
          <label className="admin-field">
            <span>URL</span>
            <input
              value={slug.startsWith("draft-") ? "" : slug}
              placeholder="made from the title"
              onChange={(event) => {
                setSlugMode("manual");
                setManualSlug(event.target.value.toLowerCase().replace(/\s+/g, "-"));
                touch();
              }}
            />
            <small className="text-muted break-all">
              {siteUrl}
              {livePath}
              {isLive && " · changing it keeps the old link working"}
            </small>
          </label>
        </div>
        <label className="admin-field">
          <span>
            Excerpt <small className="text-muted">({excerpt.length}/300, aim for 120–160)</small>
          </span>
          <textarea
            rows={3}
            maxLength={300}
            value={excerpt}
            onChange={(event) => {
              setExcerpt(event.target.value);
              touch();
            }}
            placeholder="One or two sentences for post lists, search results and link previews."
          />
        </label>
        <label className="admin-field">
          <span>Tags</span>
          <input
            value={tagsText}
            onChange={(event) => {
              setTagsText(event.target.value);
              touch();
            }}
            placeholder="practice, technique"
          />
          <small className="text-muted">Separate tags with commas.</small>
        </label>
      </section>

      <Copilot
        onApply={(kind, value) => {
          if (kind === "titles") setTitle(value);
          if (kind === "excerpt") setExcerpt(value);
          if (kind === "tags") setTagsText(value);
          touch();
        }}
        request={(kind) =>
          copilotAction({
            kind,
            title,
            excerpt,
            topic: topic?.name ?? "",
            tags,
            content,
            url: `${siteUrl}${livePath}`,
          })
        }
        currentTags={tags}
      />

      <section className="admin-panel" aria-labelledby="publishing-heading">
        <h2 id="publishing-heading" className="admin-panel-title">
          Publishing
        </h2>
        {post.status === "published" && (
          <>
            <p>
              Live at{" "}
              <a href={livePath} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-4">
                {livePath}
              </a>
              {post.publishedAt && (
                <>
                  {" since "}
                  <LocalTime iso={post.publishedAt} dateOnly />
                </>
              )}
              .
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="admin-button" onClick={unpublish} disabled={busy !== null}>
                Unpublish
              </button>
            </div>
          </>
        )}
        {post.status !== "published" && (
          <>
            {post.status === "scheduled" && post.publishAt && (
              <p>
                Goes live <LocalTime iso={post.publishAt} /> (checked every 15 minutes).
              </p>
            )}
            <div className="flex flex-wrap items-end gap-3">
              <button type="button" className="admin-button admin-button-primary" onClick={publish} disabled={busy !== null}>
                {busy === "publish" ? "Publishing…" : "Publish now"}
              </button>
              <label className="admin-field">
                <span>Or schedule for</span>
                <input type="datetime-local" value={scheduleValue} onChange={(event) => setScheduleAt(event.target.value)} />
              </label>
              <button type="button" className="admin-button" onClick={schedule} disabled={busy !== null}>
                {post.status === "scheduled" ? "Reschedule" : "Schedule"}
              </button>
              {post.status === "scheduled" && (
                <button type="button" className="admin-button" onClick={unpublish} disabled={busy !== null}>
                  Cancel schedule
                </button>
              )}
            </div>
          </>
        )}
        <div className="border-t border-border pt-4">
          <button type="button" className="admin-button admin-button-danger" onClick={remove} disabled={busy !== null}>
            Delete post
          </button>
        </div>
      </section>
    </div>
  );
}

function StatusPill({ status, publishAt }: { status: EditorPost["status"]; publishAt: string | null }) {
  return (
    <span className={`status-pill status-${status}`}>
      {status === "published" ? (
        "Live"
      ) : status === "scheduled" && publishAt ? (
        <>
          Scheduled&nbsp;
          <LocalTime iso={publishAt} dateOnly />
        </>
      ) : (
        "Draft"
      )}
    </span>
  );
}

function Copilot({
  request,
  onApply,
  currentTags,
}: {
  request: (kind: CopilotKind) => ReturnType<typeof copilotAction>;
  onApply: (kind: "titles" | "excerpt" | "tags", value: string) => void;
  currentTags: string[];
}) {
  const [loading, setLoading] = useState<CopilotKind | null>(null);
  const [suggestion, setSuggestion] = useState<CopilotSuggestion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const ask = async (kind: CopilotKind) => {
    setLoading(kind);
    setError(null);
    try {
      const result = await request(kind);
      if (result.ok) setSuggestion(result.suggestion);
      else setError(result.error);
    } finally {
      setLoading(null);
    }
  };

  const copy = async (label: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const askButton = (kind: CopilotKind, label: string) => (
    <button type="button" className="admin-button" onClick={() => ask(kind)} disabled={loading !== null}>
      {loading === kind ? "Thinking…" : label}
    </button>
  );

  return (
    <section className="admin-panel" aria-labelledby="copilot-heading">
      <h2 id="copilot-heading" className="admin-panel-title">
        Copilot
      </h2>
      <p className="text-sm text-muted">Suggestions from what you&apos;ve written. It never changes the post itself.</p>
      <div className="flex flex-wrap gap-2">
        {askButton("titles", "Suggest titles")}
        {askButton("excerpt", "Suggest an excerpt")}
        {askButton("tags", "Suggest tags")}
        {askButton("social", "Draft social posts")}
      </div>
      {error && (
        <p role="alert" className="admin-alert admin-alert-error">
          {error}
        </p>
      )}
      {suggestion && suggestion.kind !== "social" && (
        <ul className="flex flex-col gap-2">
          {suggestion.kind === "tags" ? (
            <li className="flex flex-wrap items-center gap-2">
              <span>{suggestion.options.join(", ")}</span>
              <button
                type="button"
                className="admin-button"
                onClick={() => onApply("tags", [...new Set([...currentTags, ...suggestion.options])].join(", "))}
              >
                Add these tags
              </button>
            </li>
          ) : (
            suggestion.options.map((option) => (
              <li key={option} className="flex flex-wrap items-center justify-between gap-2 rounded border border-border p-3">
                <span>{option}</span>
                <button type="button" className="admin-button" onClick={() => onApply(suggestion.kind as "titles" | "excerpt", option)}>
                  Use this
                </button>
              </li>
            ))
          )}
        </ul>
      )}
      {suggestion?.kind === "social" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["X", suggestion.x],
              ["LinkedIn", suggestion.linkedin],
            ] as const
          ).map(([label, text]) => (
            <div key={label} className="flex flex-col gap-2 rounded border border-border p-3">
              <strong className="text-sm">{label}</strong>
              <p className="whitespace-pre-line text-sm">{text}</p>
              <button type="button" className="admin-button self-start" onClick={() => copy(label, text)}>
                {copied === label ? "Copied" : "Copy"}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
