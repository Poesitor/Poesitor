import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { posts } from "@/db/schema";
import { createTestDb, doc, resetTestDb, topicId } from "@/test/db";
import { createTopic, deleteTopic, listTopicsWithCounts, TopicError, updateTopic } from "./topics";

let db: Db;
let close: () => Promise<void>;

const fields = { name: "Home studio", description: "Recording at home.", accentLight: "#1D4ED8", accentDark: "#60a5fa", position: 5 };

beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());
beforeEach(async () => {
  await resetTestDb(db);
  // resetTestDb keeps topics; drop any this file added.
  for (const topic of await listTopicsWithCounts(db)) {
    if (!["music", "software"].includes(topic.slug)) await deleteTopic(db, topic.id);
  }
});

describe("topics", () => {
  it("creates a topic with a clean slug and lowercased colours", async () => {
    const id = await createTopic(db, " Home-Studio ", fields);
    const topic = (await listTopicsWithCounts(db)).find((row) => row.id === id);
    expect(topic).toMatchObject({ slug: "home-studio", name: "Home studio", accentLight: "#1d4ed8", postCount: 0 });
  });

  it("refuses slugs that clash with pages, other topics or the URL rules", async () => {
    await expect(createTopic(db, "about", fields)).rejects.toThrow(TopicError);
    await expect(createTopic(db, "admin", fields)).rejects.toThrow(TopicError);
    await expect(createTopic(db, "music", fields)).rejects.toThrow(/already a topic/);
    await expect(createTopic(db, "two  words", fields)).rejects.toThrow(TopicError);
    await expect(createTopic(db, "ends-", fields)).rejects.toThrow(TopicError);
  });

  it("refuses colours that aren't hex", async () => {
    await expect(createTopic(db, "studio", { ...fields, accentDark: "blue" })).rejects.toThrow(/isn't a colour/);
  });

  it("updates everything but the slug", async () => {
    const id = await topicId(db, "music");
    await updateTopic(db, id, { ...fields, name: "Music and sound" });
    const topic = (await listTopicsWithCounts(db)).find((row) => row.id === id);
    expect(topic).toMatchObject({ slug: "music", name: "Music and sound" });
  });

  it("won't delete a topic that has posts", async () => {
    const music = await topicId(db, "music");
    await db.insert(posts).values({ topicId: music, slug: "a-post", title: "A post", content: doc("Hi") });
    await expect(deleteTopic(db, music)).rejects.toThrow(/has 1 post/);
    const studio = await createTopic(db, "studio", fields);
    await deleteTopic(db, studio);
    expect((await listTopicsWithCounts(db)).map((row) => row.slug).sort()).toEqual(["music", "software"]);
  });
});
