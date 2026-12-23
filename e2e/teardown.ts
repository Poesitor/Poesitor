import { existsSync } from "node:fs";
import { MARK, withDb } from "./helpers";

/** Removes everything the tests created, so they can run against a development database. */
export default async function teardown() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  await withDb(async (client) => {
    await client.query("delete from posts where title like $1", [`${MARK} %`]);
    if (process.env.E2E_STARTED_AT) {
      await client.query("delete from posts where title = '' and created_at >= $1", [process.env.E2E_STARTED_AT]);
    }
    await client.query("delete from topics where slug like $1", [`${MARK.toLowerCase()}-%`]);
    await client.query("delete from contact_messages where name like $1", [`${MARK} %`]);
    await client.query("delete from projects where title like $1", [`${MARK} %`]);
    await client.query("delete from rate_limits where key like 'contact:%'");
    await client.query(
      `update pages set content = '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb where content::text like $1`,
      [`%${MARK} %`],
    );
  });
}
