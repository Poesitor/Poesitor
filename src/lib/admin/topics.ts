import { asc, count, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { posts, topics } from "@/db/schema";
import { SLUG_PATTERN } from "@/lib/doc/text";
import { HEX_COLOR, RESERVED_SLUGS } from "@/lib/topics";

// Topic rules. A topic's slug is the first part of every post URL in it, so it
// is fixed once created, and a topic with posts can't be deleted.

export class TopicError extends Error {}

export type TopicFields = {
  name: string;
  description: string;
  accentLight: string;
  accentDark: string;
  position: number;
};

export type TopicRow = typeof topics.$inferSelect & { postCount: number };

function checkFields(fields: TopicFields): TopicFields {
  const name = fields.name.trim();
  const description = fields.description.trim();
  if (!name) throw new TopicError("Give the topic a name.");
  if (name.length > 60) throw new TopicError("Keep the name under 60 characters.");
  if (description.length > 300) throw new TopicError("Keep the description under 300 characters.");
  for (const colour of [fields.accentLight, fields.accentDark]) {
    if (!HEX_COLOR.test(colour)) throw new TopicError(`"${colour}" isn't a colour like #1d4ed8.`);
  }
  if (!Number.isInteger(fields.position)) throw new TopicError("Order must be a whole number.");
  return { ...fields, name, description, accentLight: fields.accentLight.toLowerCase(), accentDark: fields.accentDark.toLowerCase() };
}

export function checkTopicSlug(slug: string): string {
  const clean = slug.trim().toLowerCase();
  if (!SLUG_PATTERN.test(clean)) {
    throw new TopicError("Use lowercase letters, numbers and single hyphens for the slug, like home-studio.");
  }
  if (RESERVED_SLUGS.has(clean)) throw new TopicError(`"${clean}" is already used by a page on the site.`);
  return clean;
}

export async function listTopicsWithCounts(db: Db): Promise<TopicRow[]> {
  const rows = await db
    .select({ topic: topics, postCount: count(posts.id) })
    .from(topics)
    .leftJoin(posts, eq(posts.topicId, topics.id))
    .groupBy(topics.id)
    .orderBy(asc(topics.position), asc(topics.id));
  return rows.map((row) => ({ ...row.topic, postCount: row.postCount }));
}

export async function createTopic(db: Db, slug: string, fields: TopicFields): Promise<number> {
  const cleanSlug = checkTopicSlug(slug);
  const clean = checkFields(fields);
  const [clash] = await db.select({ id: topics.id }).from(topics).where(eq(topics.slug, cleanSlug)).limit(1);
  if (clash) throw new TopicError(`There's already a topic at /${cleanSlug}.`);
  const [row] = await db
    .insert(topics)
    .values({ slug: cleanSlug, ...clean })
    .returning({ id: topics.id });
  return row.id;
}

export async function updateTopic(db: Db, id: number, fields: TopicFields): Promise<void> {
  const clean = checkFields(fields);
  const updated = await db.update(topics).set(clean).where(eq(topics.id, id)).returning({ id: topics.id });
  if (updated.length === 0) throw new TopicError("That topic doesn't exist any more.");
}

export async function deleteTopic(db: Db, id: number): Promise<void> {
  const [{ total }] = await db.select({ total: count() }).from(posts).where(eq(posts.topicId, id));
  if (total > 0) {
    throw new TopicError(`This topic has ${total} post${total === 1 ? "" : "s"}. Move or delete them first.`);
  }
  await db.delete(topics).where(eq(topics.id, id));
}
