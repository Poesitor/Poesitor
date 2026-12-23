import "server-only";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/** Any Drizzle Postgres database with this schema: node-postgres in the app, PGlite in tests. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = PgDatabase<any, typeof schema> & PgDatabase<PgQueryResultHKT, typeof schema>;

const globalForDb = globalThis as unknown as { poesitorDb?: Db };

/**
 * The database, created on first use so pages that never touch it don't need
 * DATABASE_URL. In production this is Neon's pooled connection string; locally
 * it's the embedded Postgres from `npm run db:local`.
 */
export function getDb(): Db {
  if (globalForDb.poesitorDb) return globalForDb.poesitorDb;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Locally, run `npm run db:local` and copy .env.example to .env.local. On Vercel, connect the Neon integration.",
    );
  }
  const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 10_000 });
  const db = drizzle(pool, { schema }) as unknown as Db;
  globalForDb.poesitorDb = db;
  return db;
}

export { schema };
