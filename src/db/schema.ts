import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { DocNode } from "../lib/doc/types";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const topics = pgTable("topics", {
  id: serial("id").primaryKey(),
  // Fixed once created: renaming a topic's slug would break every post URL in it.
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  accentLight: text("accent_light").notNull(),
  accentDark: text("accent_dark").notNull(),
  position: integer("position").notNull().default(0),
  createdAt: createdAt(),
});

// "scheduled" and publish_at are left over from scheduled publishing, which
// was removed on 2026-12-23 (migration 0001 turned scheduled posts back into
// drafts). Nothing reads or writes them. Drop both in a later release, once no
// deployed code knows about them.
export const postStatus = pgEnum("post_status", ["draft", "scheduled", "published"]);

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    topicId: integer("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    content: jsonb("content").$type<DocNode>().notNull(),
    readingMinutes: integer("reading_minutes").notNull().default(1),
    status: postStatus("status").notNull().default("draft"),
    /** Unused: see the note on postStatus. */
    publishAt: timestamp("publish_at", { withTimezone: true }),
    /** The first time the post went live: the date readers see. Kept if it's unpublished. */
    publishedAt: timestamp("published_at", { withTimezone: true }),
    /** The last time a published post's words changed. */
    revisedAt: timestamp("revised_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("posts_topic_slug_unique").on(t.topicId, t.slug),
    index("posts_status_published_at").on(t.status, t.publishedAt),
  ],
);

/**
 * An old post URL that now points at a post's current URL. Written whenever a
 * published post's slug or topic changes. Resolved by post id, so there are no
 * redirect chains: it always lands on wherever the post lives now.
 */
export const redirects = pgTable("redirects", {
  fromPath: text("from_path").primaryKey(),
  postId: integer("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
});

/** Editable static pages: "about" and "work-with-me". */
export const pages = pgTable("pages", {
  key: text("key").primaryKey(),
  content: jsonb("content").$type<DocNode>().notNull(),
  updatedAt: updatedAt(),
});

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  url: text("url"),
  repoUrl: text("repo_url"),
  imageUrl: text("image_url"),
  imageWidth: integer("image_width"),
  imageHeight: integer("image_height"),
  position: integer("position").notNull().default(0),
  createdAt: createdAt(),
});

/** Every uploaded file, so images can be found and reused. */
export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  storageKey: text("storage_key").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  width: integer("width"),
  height: integer("height"),
  blurDataUrl: text("blur_data_url"),
  createdAt: createdAt(),
});

export const contactKind = pgEnum("contact_kind", ["job", "freelance", "collaboration", "other"]);
export const contactStatus = pgEnum("contact_status", ["new", "read", "archived"]);
/** "unchecked" means moderation hasn't run or failed: treat it as needing a human look. */
export const moderationVerdict = pgEnum("moderation_verdict", ["unchecked", "genuine", "spam", "abusive"]);

export const contactMessages = pgTable(
  "contact_messages",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    kind: contactKind("kind").notNull(),
    body: text("body").notNull(),
    status: contactStatus("status").notNull().default("new"),
    verdict: moderationVerdict("verdict").notNull().default("unchecked"),
    verdictReason: text("verdict_reason"),
    verdictModel: text("verdict_model"),
    createdAt: createdAt(),
  },
  (t) => [index("contact_messages_created_at").on(t.createdAt)],
);

/** Fixed-window counters for rate limits (no Redis needed). */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);
