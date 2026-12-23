// A real Postgres for local development, no Docker needed. The data lives in
// .data/postgres and survives restarts. Leave this running while you use
// `npm run dev`, and stop it with Ctrl+C.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import EmbeddedPostgres from "embedded-postgres";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const LOCAL_PORT = 5433;
export const LOCAL_URL = `postgres://postgres:postgres@localhost:${LOCAL_PORT}/poesitor`;

export async function startLocalPostgres({ dataDir = path.join(root, ".data", "postgres"), port = LOCAL_PORT, database = "poesitor" } = {}) {
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: "postgres",
    password: "postgres",
    port,
    persistent: true,
    onLog: () => {},
  });
  if (!existsSync(path.join(dataDir, "PG_VERSION"))) {
    await pg.initialise();
  }
  await pg.start();
  try {
    await pg.createDatabase(database);
  } catch {
    // It already exists.
  }
  return pg;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const pg = await startLocalPostgres();
  console.log(`Postgres is running: ${LOCAL_URL}`);
  console.log("Press Ctrl+C to stop it.");
  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}
