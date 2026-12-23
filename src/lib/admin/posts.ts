import { and, desc, eq, lte, ne, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { posts, redirects, topics } from "@/db/schema";
import { readingMinutes, SLUG_PATTERN } from "@/lib/doc/text";
import { EMPTY_DOC, type DocNode } from "@/lib/doc/types";

// Post rules, independent of Next.js so they can be tested against a real
// Postgres. Server actions call these after checking the admin is signed in.
//
// Invariants:
// - A URL that was ever published returns the post or redirects to it.
// - A redirect never hides a live post: publishing at a path deletes any redirect from it.
// - (topic, slug) is unique.
// - Publishing a scheduled post happens once, however often the scheduler runs.

export class PostError extends Error {}

export type PostInput = {
  title: string;
  slug: string;
  topicId: number;
  excerpt: string;
  tags: string[];
  content: DocNode;
};

export type AdminPost = typeof posts.$inferSelect & { topicSlug: string; topicName: string };

const pathOf = (topicSlug: string, slug: string) => `/${topicSlug}/${slug}`;

/** JSON with object keys sorted. Postgres jsonb reorders keys, so plain JSON.stringify can't compare. */
function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item,
  );
}

async function topicSlugOf(db: Db, topicId: number): Promise<string> {
  const [topic] = await db.select({ slug: topics.slug }).from(topics).where(eq(topics.id, topicId)).limit(1);
  if (!topic) throw new PostError("That topic doesn't exist.");
  return topic.slug;
}

export async function getAdminPost(db: Db, id: number): Promise<AdminPost | null> {
  const [row] = await db
    .select({ post: posts, topicSlug: topics.slug, topicName: topics.name })
    .from(posts)
    .innerJoin(topics, eq(posts.topicId, topics.id))
    .where(eq(posts.id, id))
    .limit(1);
  return row ? { ...row.post, topicSlug: row.topicSlug, topicName: row.topicName } : null;
}

export async function listAdminPosts(db: Db): Promise<AdminPost[]> {
  const rows = await db
    .select({ post: posts, topicSlug: topics.slug, topicName: topics.name })
    .from(posts)
    .innerJoin(topics, eq(posts.topicId, topics.id))
    .orderBy(desc(posts.updatedAt));
  return rows.map((row) => ({ ...row.post, topicSlug: row.topicSlug, topicName: row.topicName }));
}

/** A new, empty draft in a topic. Its slug is a placeholder until it gets a title. */
export async function createDraft(db: Db, topicId: number): Promise<number> {
  await topicSlugOf(db, topicId);
  const [row] = await db
    .insert(posts)
    .values({
      topicId,
      title: "",
      slug: `draft-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      content: EMPTY_DOC,
    })
    .returning({ id: posts.id });
  return row.id;
}

function cleanInput(input: PostInput): PostInput {
  const tags = [...new Set(input.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean))].slice(0, 12);
  return {
    ...input,
    title: input.title.trim(),
    slug: input.slug.trim().toLowerCase(),
    excerpt: input.excerpt.trim(),
    tags,
  };
}

/**
 * Saves the editor's fields. If a published post moves (new slug or topic),
 * its old URL becomes a redirect so shared links keep working.
 */
export async function savePost(db: Db, id: number, rawInput: PostInput, now = new Date()): Promise<AdminPost> {
  const input = cleanInput(rawInput);
  if (!SLUG_PATTERN.test(input.slug)) {
    throw new PostError("The URL must be lowercase words joined by hyphens, like my-first-post.");
  }
  if (input.title.length > 200) throw new PostError("The title is too long (200 characters at most).");
  if (input.excerpt.length > 300) throw new PostError("The excerpt is too long (300 characters at most).");

  return db.transaction(async (tx) => {
    const existing = await getAdminPost(tx as unknown as Db, id);
    if (!existing) throw new PostError("That post doesn't exist any more.");
    const newTopicSlug = await topicSlugOf(tx as unknown as Db, input.topicId);

    const [clash] = await tx
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.topicId, input.topicId), eq(posts.slug, input.slug), ne(posts.id, id)))
      .limit(1);
    if (clash) throw new PostError("Another post in this topic already uses that URL.");

    const oldPath = pathOf(existing.topicSlug, existing.slug);
    const newPath = pathOf(newTopicSlug, input.slug);
    const isLive = existing.status === "published";

    if (isLive && oldPath !== newPath) {
      await tx
        .insert(redirects)
        .values({ fromPath: oldPath, postId: id })
        .onConflictDoUpdate({ target: redirects.fromPath, set: { postId: id, createdAt: now } });
    }
    if (isLive) {
      await tx.delete(redirects).where(eq(redirects.fromPath, newPath));
    }

    const contentChanged = stableJson(existing.content) !== stableJson(input.content);
    await tx
      .update(posts)
      .set({
        title: input.title,
        slug: input.slug,
        topicId: input.topicId,
        excerpt: input.excerpt,
        tags: input.tags,
        content: input.content,
        readingMinutes: readingMinutes(input.content),
        updatedAt: now,
        revisedAt: isLive && contentChanged ? now : existing.revisedAt,
      })
      .where(eq(posts.id, id));

    return (await getAdminPost(tx as unknown as Db, id))!;
  });
}

function assertPublishable(post: AdminPost) {
  const missing = [!post.title && "a title", !post.excerpt && "an excerpt"].filter(Boolean);
  if (missing.length > 0) throw new PostError(`Add ${missing.join(" and ")} before publishing.`);
  if (post.slug.startsWith("draft-")) throw new PostError("Give the post its own URL before publishing.");
}

export async function publishPost(db: Db, id: number, now = new Date()): Promise<AdminPost> {
  return db.transaction(async (tx) => {
    const post = await getAdminPost(tx as unknown as Db, id);
    if (!post) throw new PostError("That post doesn't exist any more.");
    assertPublishable(post);
    await tx
      .update(posts)
      .set({ status: "published", publishedAt: post.publishedAt ?? now, publishAt: null, updatedAt: now })
      .where(eq(posts.id, id));
    await tx.delete(redirects).where(eq(redirects.fromPath, pathOf(post.topicSlug, post.slug)));
    return (await getAdminPost(tx as unknown as Db, id))!;
  });
}

export async function schedulePost(db: Db, id: number, at: Date, now = new Date()): Promise<AdminPost> {
  if (Number.isNaN(at.getTime())) throw new PostError("That isn't a valid date and time.");
  if (at.getTime() <= now.getTime()) throw new PostError("Pick a time in the future, or publish now.");
  const post = await getAdminPost(db, id);
  if (!post) throw new PostError("That post doesn't exist any more.");
  if (post.status === "published") throw new PostError("This post is already live. Unpublish it first to schedule it.");
  assertPublishable(post);
  await db.update(posts).set({ status: "scheduled", publishAt: at, updatedAt: now }).where(eq(posts.id, id));
  return (await getAdminPost(db, id))!;
}

/** Back to draft. The URL stops working; publishedAt is kept so republishing keeps the original date. */
export async function unpublishPost(db: Db, id: number, now = new Date()): Promise<AdminPost> {
  await db.update(posts).set({ status: "draft", publishAt: null, updatedAt: now }).where(eq(posts.id, id));
  const post = await getAdminPost(db, id);
  if (!post) throw new PostError("That post doesn't exist any more.");
  return post;
}

export async function deletePost(db: Db, id: number): Promise<void> {
  await db.delete(posts).where(eq(posts.id, id));
}

/**
 * Publishes every scheduled post whose time has come. The WHERE clause makes
 * it idempotent: a post that's already published isn't matched again, so
 * overlapping or repeated scheduler runs publish each post exactly once.
 */
export async function publishDuePosts(db: Db, now = new Date()): Promise<{ id: number; path: string }[]> {
  return db.transaction(async (tx) => {
    const published = await tx
      .update(posts)
      .set({
        status: "published",
        publishedAt: sql`coalesce(${posts.publishedAt}, ${posts.publishAt})`,
        publishAt: null,
        updatedAt: now,
      })
      .where(and(eq(posts.status, "scheduled"), lte(posts.publishAt, now)))
      .returning({ id: posts.id, slug: posts.slug, topicId: posts.topicId });

    const result: { id: number; path: string }[] = [];
    for (const post of published) {
      const path = pathOf(await topicSlugOf(tx as unknown as Db, post.topicId), post.slug);
      await tx.delete(redirects).where(eq(redirects.fromPath, path));
      result.push({ id: post.id, path });
    }
    return result;
  });
}
