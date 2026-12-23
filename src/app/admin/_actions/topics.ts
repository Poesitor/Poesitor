"use server";

import { updateTag } from "next/cache";
import { getDb } from "@/db";
import { done, failed, type FormState } from "@/lib/admin/form-state";
import { createTopic, deleteTopic, type TopicFields, TopicError, updateTopic } from "@/lib/admin/topics";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/content";

function fieldsFrom(formData: FormData): TopicFields {
  return {
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    accentLight: String(formData.get("accentLight") ?? ""),
    accentDark: String(formData.get("accentDark") ?? ""),
    position: Number(formData.get("position") ?? 0),
  };
}

async function attempt(change: () => Promise<unknown>, success: string): Promise<FormState> {
  try {
    await change();
  } catch (error) {
    if (error instanceof TopicError) return failed(error.message);
    throw error;
  }
  // Topic names and colours show on every reader page, and post lists group by topic.
  updateTag(TAGS.topics);
  updateTag(TAGS.posts);
  return done(success);
}

export async function createTopicAction(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  return attempt(() => createTopic(getDb(), String(formData.get("slug") ?? ""), fieldsFrom(formData)), "Topic added.");
}

export async function updateTopicAction(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  return attempt(() => updateTopic(getDb(), Number(formData.get("id")), fieldsFrom(formData)), "Saved.");
}

export async function deleteTopicAction(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  return attempt(() => deleteTopic(getDb(), Number(formData.get("id"))), "Deleted.");
}
