"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import {
  type AdminPost,
  createDraft,
  deletePost,
  PostError,
  publishPost,
  savePost,
  schedulePost,
  unpublishPost,
} from "@/lib/admin/posts";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/content";
import type { DocNode } from "@/lib/doc/types";
import { type EditorPost, toEditorPost } from "@/lib/admin/editor-post";

// Every action checks the admin session first: server actions are public
// endpoints, and anyone can call one directly without loading a page.

export type PostActionResult = { ok: true; post: EditorPost } | { ok: false; error: string };

const docSchema = z.custom<DocNode>(
  (value) => typeof value === "object" && value !== null && (value as DocNode).type === "doc",
  "The post body is not a valid document.",
);

const inputSchema = z.object({
  title: z.string().max(200),
  slug: z.string().max(100),
  topicId: z.number().int().positive(),
  excerpt: z.string().max(300),
  tags: z.array(z.string().max(40)).max(12),
  content: docSchema,
});

async function run(
  change: () => Promise<AdminPost>,
  affectsReaders: (post: AdminPost) => boolean,
): Promise<PostActionResult> {
  try {
    const post = await change();
    if (affectsReaders(post)) updateTag(TAGS.posts);
    return { ok: true, post: toEditorPost(post) };
  } catch (error) {
    if (error instanceof PostError) return { ok: false, error: error.message };
    throw error;
  }
}

export async function createPostAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const topicId = Number(formData.get("topicId"));
  if (!Number.isInteger(topicId) || topicId <= 0) redirect("/admin");
  const id = await createDraft(getDb(), topicId);
  redirect(`/admin/posts/${id}`);
}

export async function savePostAction(id: number, input: unknown): Promise<PostActionResult> {
  await requireAdmin();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: z.prettifyError(parsed.error) };
  return run(() => savePost(getDb(), id, parsed.data), (post) => post.status === "published");
}

export async function publishPostAction(id: number): Promise<PostActionResult> {
  await requireAdmin();
  return run(() => publishPost(getDb(), id), () => true);
}

export async function schedulePostAction(id: number, at: string): Promise<PostActionResult> {
  await requireAdmin();
  return run(() => schedulePost(getDb(), id, new Date(at)), () => false);
}

export async function unpublishPostAction(id: number): Promise<PostActionResult> {
  await requireAdmin();
  return run(() => unpublishPost(getDb(), id), () => true);
}

export async function deletePostAction(id: number): Promise<void> {
  await requireAdmin();
  await deletePost(getDb(), id);
  updateTag(TAGS.posts);
  redirect("/admin");
}
