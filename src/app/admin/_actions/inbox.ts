"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { getDb } from "@/db";
import { contactMessages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

const STATUSES = ["new", "read", "archived"] as const;

export async function setMessageStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const status = String(formData.get("status"));
  if (!STATUSES.includes(status as (typeof STATUSES)[number])) return;
  await getDb()
    .update(contactMessages)
    .set({ status: status as (typeof STATUSES)[number] })
    .where(eq(contactMessages.id, Number(formData.get("id"))));
  refresh();
}

/** For a real message the screening got wrong: moves it out of spam. */
export async function markGenuineAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await getDb()
    .update(contactMessages)
    .set({ verdict: "genuine", verdictReason: "Marked genuine by you.", verdictModel: null })
    .where(eq(contactMessages.id, Number(formData.get("id"))));
  refresh();
}

export async function deleteMessageAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await getDb()
    .delete(contactMessages)
    .where(eq(contactMessages.id, Number(formData.get("id"))));
  refresh();
}
