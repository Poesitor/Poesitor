import "server-only";
import type { contactMessages } from "@/db/schema";
import { CONTACT_KINDS } from "./contact-form";
import { absoluteUrl } from "./site";

// Resend's REST API, used only for the Work with me alert. Without a key the
// alert is skipped: messages still land in the admin inbox.

const oneLine = (text: string) => text.replace(/[\r\n]+/g, " ").slice(0, 100);

export async function sendContactAlert(message: typeof contactMessages.$inferSelect): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM;
  const to = process.env.CONTACT_TO;
  if (!apiKey || !from || !to) {
    console.warn("Work with me alert skipped: set RESEND_API_KEY, CONTACT_FROM and CONTACT_TO to get emails.");
    return;
  }

  const kind = CONTACT_KINDS[message.kind];
  const unchecked = message.verdict === "unchecked" ? " [not screened]" : "";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: message.email,
      subject: `${kind} from ${oneLine(message.name)}${unchecked}`,
      text: [
        `${message.name} <${message.email}> wrote through Work with me (${kind}):`,
        "",
        message.body,
        "",
        "---",
        message.verdict === "unchecked" ? `Not screened: ${message.verdictReason ?? "unknown reason"}` : "Screened: looks genuine.",
        `Reply to this email to answer, or open the inbox: ${absoluteUrl("/admin/inbox")}`,
      ].join("\n"),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}: ${await response.text()}`);
}
