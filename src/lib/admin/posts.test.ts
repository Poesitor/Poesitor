import { readFileSync } from "node:fs";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { posts, redirects } from "@/db/schema";
import { createTestDb, doc, resetTestDb, topicId } from "@/test/db";
import {
  createDraft,
  deletePost,
  getAdminPost,
  PostError,
  publishPost,
  savePost,
  unpublishPost,
} from "./posts";

let db: Db;
let close: () => Promise<void>;
let music: number;
let software: number;

const t0 = new Date("2026-12-22T09:00:00Z");
const later = (minutes: number) => new Date(t0.getTime() + minutes * 60_000);

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  music = await topicId(db, "music");
  software = await topicId(db, "software");
});

beforeEach(async () => {
  await resetTestDb(db);
});

afterAll(async () => {
  await close();
});

async function draft(slug = "scales", topic = music) {
  const id = await createDraft(db, topic);
  await savePost(db, id, { title: "Scales", slug, topicId: topic, excerpt: "Why scales.", tags: [], content: doc("Practise.") }, t0);
  return id;
}

async function redirectRows() {
  return db.select().from(redirects);
}

describe("drafts", () => {
  it("creates an empty draft with a placeholder URL", async () => {
    const id = await createDraft(db, music);
    const post = await getAdminPost(db, id);
    expect(post?.status).toBe("draft");
    expect(post?.slug).toMatch(/^draft-/);
  });

  it("rejects a bad URL", async () => {
    const id = await createDraft(db, music);
    await expect(
      savePost(db, id, { title: "Hi", slug: "Bad Slug", topicId: music, excerpt: "", tags: [], content: doc("") }),
    ).rejects.toThrow(PostError);
  });

  it("rejects a URL another post in the same topic already uses", async () => {
    await draft("scales");
    const second = await createDraft(db, music);
    await expect(
      savePost(db, second, { title: "Two", slug: "scales", topicId: music, excerpt: "", tags: [], content: doc("") }),
    ).rejects.toThrow(/already uses that URL/);
  });

  it("allows the same URL in a different topic", async () => {
    await draft("scales", music);
    await expect(draft("scales", software)).resolves.toBeTypeOf("number");
  });

  it("cleans tags: trimmed, lowercase, no duplicates", async () => {
    const id = await createDraft(db, music);
    const saved = await savePost(db, id, {
      title: "T",
      slug: "t",
      topicId: music,
      excerpt: "",
      tags: [" Guitar ", "guitar", "Practice", ""],
      content: doc(""),
    });
    expect(saved.tags).toEqual(["guitar", "practice"]);
  });

  it("counts reading time from the content", async () => {
    const id = await createDraft(db, music);
    const saved = await savePost(db, id, {
      title: "Long",
      slug: "long",
      topicId: music,
      excerpt: "",
      tags: [],
      content: doc("word ".repeat(1100)),
    });
    expect(saved.readingMinutes).toBe(5);
  });
});

describe("publishing", () => {
  it("needs a title and an excerpt", async () => {
    const id = await createDraft(db, music);
    await expect(publishPost(db, id)).rejects.toThrow(/Add a title and an excerpt/);
  });

  it("needs a real URL, not the draft placeholder", async () => {
    const id = await createDraft(db, music);
    const post = await getAdminPost(db, id);
    await savePost(db, id, { title: "T", slug: post!.slug, topicId: music, excerpt: "E", tags: [], content: doc("") });
    await expect(publishPost(db, id)).rejects.toThrow(/its own URL/);
  });

  it("sets the publish date once and keeps it through unpublish and republish", async () => {
    const id = await draft();
    const first = await publishPost(db, id, t0);
    expect(first.status).toBe("published");
    expect(first.publishedAt).toEqual(t0);

    await unpublishPost(db, id, later(5));
    const again = await publishPost(db, id, later(10));
    expect(again.publishedAt).toEqual(t0);
  });

  it("marks a published post as revised only when its words change", async () => {
    const id = await draft();
    await publishPost(db, id, t0);
    const sameWords = await savePost(db, id, { title: "Scales!", slug: "scales", topicId: music, excerpt: "Why scales.", tags: [], content: doc("Practise.") }, later(60));
    expect(sameWords.revisedAt).toBeNull();
    const newWords = await savePost(db, id, { title: "Scales!", slug: "scales", topicId: music, excerpt: "Why scales.", tags: [], content: doc("Practise daily.") }, later(120));
    expect(newWords.revisedAt).toEqual(later(120));
  });

  it("deleting a post removes its redirects", async () => {
    const id = await draft("old");
    await publishPost(db, id, t0);
    await savePost(db, id, { title: "Scales", slug: "new", topicId: music, excerpt: "Why scales.", tags: [], content: doc("") });
    expect(await redirectRows()).toHaveLength(1);
    await deletePost(db, id);
    expect(await redirectRows()).toHaveLength(0);
  });
});

describe("redirects", () => {
  it("does not create redirects while a post is a draft", async () => {
    const id = await draft("first-name");
    await savePost(db, id, { title: "Scales", slug: "second-name", topicId: music, excerpt: "x", tags: [], content: doc("") });
    expect(await redirectRows()).toEqual([]);
  });

  it("keeps the old URL working when a published post's slug changes", async () => {
    const id = await draft("old-name");
    await publishPost(db, id, t0);
    await savePost(db, id, { title: "Scales", slug: "new-name", topicId: music, excerpt: "x", tags: [], content: doc("") });
    expect(await redirectRows()).toMatchObject([{ fromPath: "/music/old-name", postId: id }]);
  });

  it("keeps the old URL working when a published post moves topic", async () => {
    const id = await draft("scales", music);
    await publishPost(db, id, t0);
    await savePost(db, id, { title: "Scales", slug: "scales", topicId: software, excerpt: "x", tags: [], content: doc("") });
    expect(await redirectRows()).toMatchObject([{ fromPath: "/music/scales", postId: id }]);
  });

  it("does not leave a redirect from a post's own current URL after a rename back", async () => {
    const id = await draft("a");
    await publishPost(db, id, t0);
    await savePost(db, id, { title: "S", slug: "b", topicId: music, excerpt: "x", tags: [], content: doc("") });
    await savePost(db, id, { title: "S", slug: "a", topicId: music, excerpt: "x", tags: [], content: doc("") });
    expect((await redirectRows()).map((row) => row.fromPath)).toEqual(["/music/b"]);
  });

  it("never lets a redirect hide a newly published post at the same URL", async () => {
    const moved = await draft("taken");
    await publishPost(db, moved, t0);
    await savePost(db, moved, { title: "Moved", slug: "moved-away", topicId: music, excerpt: "x", tags: [], content: doc("") });
    expect((await redirectRows()).map((row) => row.fromPath)).toContain("/music/taken");

    const fresh = await draft("taken");
    await publishPost(db, fresh, later(1));
    expect((await redirectRows()).map((row) => row.fromPath)).not.toContain("/music/taken");
  });
});

describe("removing scheduled publishing", () => {
  it("turns a post left scheduled back into a draft", async () => {
    const id = await draft();
    await db.update(posts).set({ status: "scheduled", publishAt: later(30) }).where(eq(posts.id, id));

    const migration = readFileSync(path.resolve(__dirname, "../../../drizzle/0001_unschedule_posts.sql"), "utf8");
    for (const statement of migration.split("--> statement-breakpoint")) await db.execute(sql.raw(statement));

    const [row] = await db.select().from(posts).where(eq(posts.id, id));
    expect(row.status).toBe("draft");
    expect(row.publishAt).toBeNull();
  });
});
