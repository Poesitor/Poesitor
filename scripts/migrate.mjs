// Applies database migrations, then seeds the starting topics and pages into
// an empty database. Runs before every build (see package.json): production
// deploys migrate production, preview deploys skip it (see below), and local
// builds migrate the database in .env.local.
// Migrations only move forward: add, backfill, then remove in a later release.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] };

export async function migrateAndSeed(connectionString) {
  const pool = new pg.Pool({ connectionString, max: 1 });
  try {
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder: path.join(root, "drizzle") });

    const { rows } = await pool.query("select count(*)::int as count from topics");
    if (rows[0].count === 0) {
      const topics = JSON.parse(readFileSync(path.join(root, "src", "db", "seed-topics.json"), "utf8"));
      for (const [position, topic] of topics.entries()) {
        await pool.query(
          `insert into topics (slug, name, description, accent_light, accent_dark, position)
           values ($1, $2, $3, $4, $5, $6) on conflict (slug) do nothing`,
          [topic.slug, topic.name, topic.description, topic.accent.light, topic.accent.dark, position],
        );
      }
      console.log(`Seeded ${topics.length} topics.`);
    }

    for (const key of ["about", "work-with-me"]) {
      await pool.query("insert into pages (key, content) values ($1, $2) on conflict (key) do nothing", [
        key,
        JSON.stringify(EMPTY_DOC),
      ]);
    }
    console.log("Database is up to date.");
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Vercel builds a preview of every pull request. Previews share the
  // production database, so an unmerged change must never migrate it:
  // migrations run only when a change reaches production.
  if (process.env.VERCEL_ENV === "preview") {
    console.log("Preview deployment: skipping database migrations (they run on production deploys).");
    process.exit(0);
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set: nothing to migrate.");
    process.exit(1);
  }
  migrateAndSeed(url).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
