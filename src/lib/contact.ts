import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { contactMessages } from "@/db/schema";
import { type ModerationChecks, messageText, moderate } from "./moderation";
import { hitRateLimit } from "./rate-limit";

// The Work with me form: rules for taking a message, and what happens after.

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Tell me your name.").max(100, "Keep your name under 100 characters."),
  email: z.email("That email address doesn't look right.").max(200),
  kind: z.enum(["job", "freelance", "collaboration", "other"], "Pick what this is about."),
  body: z
    .string()
    .trim()
    .min(20, "Say a little more: at least 20 characters.")
    .max(5000, "Keep the message under 5,000 characters."),
});

export type ContactInput = z.infer<typeof contactSchema>;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
/** Per visitor: a few messages an hour is plenty for a real person. */
export const VISITOR_LIMIT = { limit: 3, windowMs: HOUR };
/** For everyone together: caps what a flood can store, or spend on AI checks. */
export const SITE_LIMIT = { limit: 50, windowMs: DAY };

export type SubmitResult = { ok: true; id: number | null } | { ok: false; message: string };

/**
 * Validates and stores a message. A filled honeypot field means a bot: it is
 * told the message was sent, and nothing is stored.
 */
export async function submitContact(
  db: Db,
  raw: { name: unknown; email: unknown; kind: unknown; body: unknown; honeypot: unknown },
  visitor: string,
  now = new Date(),
): Promise<SubmitResult> {
  if (typeof raw.honeypot === "string" && raw.honeypot.trim() !== "") return { ok: true, id: null };

  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form and try again." };

  const perVisitor = await hitRateLimit(db, `contact:${visitor}`, VISITOR_LIMIT, now);
  if (!perVisitor.allowed) {
    return { ok: false, message: "You've sent a few messages already. Try again in an hour." };
  }
  const sitewide = await hitRateLimit(db, "contact:all", SITE_LIMIT, now);
  if (!sitewide.allowed) {
    return { ok: false, message: "The inbox is full for today. Try again tomorrow." };
  }

  const [row] = await db
    .insert(contactMessages)
    .values({ ...parsed.data, createdAt: now })
    .returning({ id: contactMessages.id });
  return { ok: true, id: row.id };
}

export type Notifier = (message: typeof contactMessages.$inferSelect) => Promise<void>;

/** Runs after the visitor has their answer: screens the message, then tells the author unless it's junk. */
export async function screenAndNotify(db: Db, id: number, checks: ModerationChecks, notify: Notifier): Promise<void> {
  const [message] = await db.select().from(contactMessages).where(eq(contactMessages.id, id)).limit(1);
  if (!message) return;
  const result = await moderate(messageText(message), checks);
  const [updated] = await db
    .update(contactMessages)
    .set({ verdict: result.verdict, verdictReason: result.reason, verdictModel: result.model })
    .where(eq(contactMessages.id, id))
    .returning();
  if (result.verdict === "spam" || result.verdict === "abusive") return;
  try {
    await notify(updated);
  } catch (error) {
    // The message is safe in the inbox either way.
    console.error("Couldn't send the Work with me alert email", error);
  }
}
