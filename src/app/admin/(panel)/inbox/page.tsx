import { and, desc, eq, inArray, ne, notInArray, type SQL } from "drizzle-orm";
import Link from "next/link";
import { getDb } from "@/db";
import { contactMessages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { CONTACT_KINDS } from "@/lib/contact-form";
import { deleteMessageAction, markGenuineAction, setMessageStatusAction } from "../../_actions/inbox";

export const metadata = { title: "Inbox" };

const JUNK = ["spam", "abusive"] as const;

const VIEWS: Record<string, { label: string; where: SQL | undefined }> = {
  inbox: { label: "Inbox", where: and(ne(contactMessages.status, "archived"), notInArray(contactMessages.verdict, [...JUNK])) },
  archived: { label: "Archived", where: and(eq(contactMessages.status, "archived"), notInArray(contactMessages.verdict, [...JUNK])) },
  junk: { label: "Spam and abuse", where: inArray(contactMessages.verdict, [...JUNK]) },
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
  timeZoneName: "short",
});

function StatusButton({ id, status, label }: { id: number; status: string; label: string }) {
  return (
    <form action={setMessageStatusAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button type="submit" className="admin-button">
        {label}
      </button>
    </form>
  );
}

export default async function InboxPage({ searchParams }: PageProps<"/admin/inbox">) {
  await requireAdmin();
  const requested = (await searchParams).view;
  const view = typeof requested === "string" && requested in VIEWS ? requested : "inbox";
  const messages = await getDb()
    .select()
    .from(contactMessages)
    .where(VIEWS[view].where)
    .orderBy(desc(contactMessages.createdAt))
    .limit(200);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">Work with me messages</h1>
      <nav aria-label="Message folders" className="flex flex-wrap gap-2">
        {Object.entries(VIEWS).map(([key, { label }]) => (
          <Link
            key={key}
            href={key === "inbox" ? "/admin/inbox" : `/admin/inbox?view=${key}`}
            aria-current={key === view ? "page" : undefined}
            className="admin-button aria-[current=page]:bg-foreground aria-[current=page]:text-background"
          >
            {label}
          </Link>
        ))}
      </nav>

      {messages.length === 0 ? (
        <p className="text-muted">Nothing here.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {messages.map((message) => (
            <li key={message.id} className="admin-panel flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="font-semibold">{message.name}</h2>
                <a href={`mailto:${message.email}`} className="text-sm underline underline-offset-4">
                  {message.email}
                </a>
                {message.status === "new" && <span className="status-pill status-scheduled">New</span>}
                <span className="ml-auto text-sm text-muted">{dateFormat.format(message.createdAt)}</span>
              </div>
              <p className="text-sm text-muted">
                {CONTACT_KINDS[message.kind]}
                {message.verdict === "unchecked" && " · Not screened"}
                {message.verdict !== "genuine" && message.verdictReason && ` · ${message.verdictReason}`}
              </p>
              <p className="whitespace-pre-line break-words">{message.body}</p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`mailto:${message.email}?subject=${encodeURIComponent("Re: your message on Poesitor")}`}
                  className="admin-button admin-button-primary"
                >
                  Reply
                </a>
                {message.status === "new" && <StatusButton id={message.id} status="read" label="Mark read" />}
                {message.status !== "archived" ? (
                  <StatusButton id={message.id} status="archived" label="Archive" />
                ) : (
                  <StatusButton id={message.id} status="read" label="Move to inbox" />
                )}
                {(message.verdict === "spam" || message.verdict === "abusive") && (
                  <form action={markGenuineAction}>
                    <input type="hidden" name="id" value={message.id} />
                    <button type="submit" className="admin-button">
                      Not spam
                    </button>
                  </form>
                )}
                <form action={deleteMessageAction}>
                  <input type="hidden" name="id" value={message.id} />
                  <button type="submit" className="admin-button admin-button-danger">
                    Delete
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
