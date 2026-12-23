import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb, schema } from "@/db";
import type { DocNode } from "./doc/types";
import type { Topic } from "./topics";

// What readers see. Every read is cached with a tag and kept until the admin or
// the scheduler changes something and refreshes that tag, so reader pages are
// static and readers never wait on the database.

export const TAGS = {
  posts: "posts",
  topics: "topics",
  pages: "pages",
  projects: "projects",
} as const;

export type PostSummary = {
  id: number;
  topic: string;
  slug: string;
  title: string;
  excerpt: string;
  /** ISO 8601: when it first went live (or now, for an unpublished preview). */
  date: string;
  /** ISO 8601: set when the words changed a day or more after publishing. */
  updated?: string;
  tags: string[];
  readingMinutes: number;
  draft: boolean;
};

export type Post = PostSummary & { content: DocNode };

export type Project = {
  id: number;
  title: string;
  description: string;
  url: string | null;
  repoUrl: string | null;
  image: { src: string; width: number | null; height: number | null } | null;
};

const { posts, topics, redirects, pages, projects } = schema;
const DAY = 24 * 60 * 60 * 1000;

export function toTopic(row: typeof topics.$inferSelect): Topic {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    accent: { light: row.accentLight, dark: row.accentDark },
  };
}

export function toPostSummary(row: typeof posts.$inferSelect, topicSlug: string): PostSummary {
  const published = row.publishedAt ?? row.updatedAt;
  const revised = row.revisedAt && row.revisedAt.getTime() - published.getTime() >= DAY ? row.revisedAt : null;
  return {
    id: row.id,
    topic: topicSlug,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    date: published.toISOString(),
    updated: revised?.toISOString(),
    tags: row.tags,
    readingMinutes: row.readingMinutes,
    draft: row.status !== "published",
  };
}

export function postPath(post: Pick<PostSummary, "topic" | "slug">): string {
  return `/${post.topic}/${post.slug}`;
}

export async function getTopics(): Promise<Topic[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.topics);
  const rows = await getDb().select().from(topics).orderBy(asc(topics.position), asc(topics.id));
  return rows.map(toTopic);
}

export async function getTopic(slug: string): Promise<Topic | undefined> {
  return (await getTopics()).find((topic) => topic.slug === slug);
}

/** Every published post, newest first, without the body. */
export async function getPublishedPosts(): Promise<PostSummary[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.posts, TAGS.topics);
  const rows = await getDb()
    .select({ post: posts, topicSlug: topics.slug })
    .from(posts)
    .innerJoin(topics, eq(posts.topicId, topics.id))
    .where(eq(posts.status, "published"))
    .orderBy(desc(posts.publishedAt), asc(posts.title));
  return rows.map(({ post, topicSlug }) => toPostSummary(post, topicSlug));
}

export async function getPublishedPostsByTopic(topicSlug: string): Promise<PostSummary[]> {
  return (await getPublishedPosts()).filter((post) => post.topic === topicSlug);
}

export async function getPublishedPost(topicSlug: string, slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.posts, TAGS.topics);
  const [row] = await getDb()
    .select({ post: posts, topicSlug: topics.slug })
    .from(posts)
    .innerJoin(topics, eq(posts.topicId, topics.id))
    .where(and(eq(topics.slug, topicSlug), eq(posts.slug, slug), eq(posts.status, "published")))
    .limit(1);
  if (!row) return null;
  return { ...toPostSummary(row.post, row.topicSlug), content: row.post.content };
}

/** Where an old post URL lives now, if the post is still published. */
export async function findRedirect(path: string): Promise<string | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.posts, TAGS.topics);
  const [row] = await getDb()
    .select({ slug: posts.slug, topicSlug: topics.slug })
    .from(redirects)
    .innerJoin(posts, eq(redirects.postId, posts.id))
    .innerJoin(topics, eq(posts.topicId, topics.id))
    .where(and(eq(redirects.fromPath, path), eq(posts.status, "published")))
    .limit(1);
  return row ? `/${row.topicSlug}/${row.slug}` : null;
}

export async function getPage(key: "about" | "work-with-me"): Promise<DocNode | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.pages);
  const [row] = await getDb().select().from(pages).where(eq(pages.key, key)).limit(1);
  return row?.content ?? null;
}

export async function getProjects(): Promise<Project[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.projects);
  const rows = await getDb().select().from(projects).orderBy(asc(projects.position), desc(projects.createdAt));
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    url: row.url,
    repoUrl: row.repoUrl,
    image: row.imageUrl ? { src: row.imageUrl, width: row.imageWidth, height: row.imageHeight } : null,
  }));
}

/** True when a document has no text, images or embeds: an unwritten page. */
export function isEmptyDoc(doc: DocNode | null): boolean {
  if (!doc) return true;
  const hasContent = (node: DocNode): boolean =>
    (node.type === "text" && Boolean(node.text?.trim())) ||
    ["image", "gallery", "youtube", "linkCard", "horizontalRule", "codeBlock"].includes(node.type) ||
    (node.content ?? []).some(hasContent);
  return !hasContent(doc);
}
