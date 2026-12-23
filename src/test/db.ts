import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Db } from "@/db";
import * as schema from "@/db/schema";

/**
 * A fresh, in-memory Postgres (PGlite) with the real migrations applied and two
 * topics seeded. Create one per test file and call resetTestDb before each test.
 */
export async function createTestDb(): Promise<{ db: Db; close: () => Promise<void> }> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.resolve(__dirname, "../../drizzle") });
  await db.insert(schema.topics).values([
    { slug: "music", name: "Music", description: "Music.", accentLight: "#be123c", accentDark: "#fb7185", position: 0 },
    { slug: "software", name: "Software", description: "Software.", accentLight: "#1d4ed8", accentDark: "#60a5fa", position: 1 },
  ]);
  return { db: db as unknown as Db, close: () => client.close() };
}

export async function topicId(db: Db, slug: string): Promise<number> {
  const rows = await db.select().from(schema.topics);
  const topic = rows.find((row) => row.slug === slug);
  if (!topic) throw new Error(`No topic ${slug}`);
  return topic.id;
}

/** Empties everything but the topics, so one database can serve a whole test file. */
export async function resetTestDb(db: Db): Promise<void> {
  await db.execute(
    sql`truncate posts, redirects, pages, projects, media, contact_messages, rate_limits restart identity cascade`,
  );
}

export function doc(text: string) {
  return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
}
