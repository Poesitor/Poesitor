"use server";

import { updateTag } from "next/cache";
import { getDb } from "@/db";
import { pages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/content";
import type { DocNode } from "@/lib/doc/types";

export type PageKey = "about" | "work-with-me";
export type SavePageResult = { ok: true } | { ok: false; error: string };

const KEYS: PageKey[] = ["about", "work-with-me"];

export async function savePageAction(key: PageKey, content: DocNode): Promise<SavePageResult> {
  await requireAdmin();
  if (!KEYS.includes(key)) return { ok: false, error: "There's no such page." };
  if (!content || typeof content !== "object" || content.type !== "doc") {
    return { ok: false, error: "The page body is not a valid document." };
  }
  await getDb()
    .insert(pages)
    .values({ key, content })
    .onConflictDoUpdate({ target: pages.key, set: { content, updatedAt: new Date() } });
  updateTag(TAGS.pages);
  return { ok: true };
}
