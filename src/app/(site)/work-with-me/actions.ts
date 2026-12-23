"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { getDb } from "@/db";
import { aiModel, generateStructured, isFlaggedByModeration } from "@/lib/ai";
import { screenAndNotify, submitContact } from "@/lib/contact";
import type { ContactState } from "@/lib/contact-form";
import { sendContactAlert } from "@/lib/email";
import { CLASSIFY_INSTRUCTIONS, classification } from "@/lib/moderation";
import { hashIdentifier } from "@/lib/rate-limit";

// A public action: anyone can call it. It validates everything, rate-limits by
// visitor, and does the slow parts (AI screening, the email) after answering.

export async function sendMessageAction(_state: ContactState, formData: FormData): Promise<ContactState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    kind: String(formData.get("kind") ?? ""),
    body: String(formData.get("body") ?? ""),
  };
  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-real-ip") ?? requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const db = getDb();

  let result;
  try {
    result = await submitContact(db, { ...values, honeypot: formData.get("website") }, hashIdentifier(ip));
  } catch (error) {
    console.error("Work with me message failed", error);
    return { status: "error", message: "Something went wrong on my side. Please try again in a minute.", values };
  }
  if (!result.ok) return { status: "error", message: result.message, values };

  const id = result.id;
  if (id !== null) {
    after(() =>
      screenAndNotify(
        db,
        id,
        {
          flag: isFlaggedByModeration,
          classify: (text) => generateStructured(classification, "classification", CLASSIFY_INSTRUCTIONS, text),
          model: aiModel,
        },
        sendContactAlert,
      ),
    );
  }
  return { status: "sent" };
}
