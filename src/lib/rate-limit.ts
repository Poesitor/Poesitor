import { createHash } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { rateLimits } from "@/db/schema";

// Fixed-window counters in Postgres, so there's no Redis to run. Each call
// counts one hit and says whether it is still within the limit.

const DAY = 24 * 60 * 60 * 1000;

export async function hitRateLimit(
  db: Db,
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
  now = new Date(),
): Promise<{ allowed: boolean; count: number }> {
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
  const [row] = await db
    .insert(rateLimits)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });
  // Old windows are useless; clearing them here keeps the table tiny.
  await db.delete(rateLimits).where(lt(rateLimits.windowStart, new Date(now.getTime() - Math.max(windowMs, DAY))));
  return { allowed: row.count <= limit, count: row.count };
}

/** A stable stand-in for an IP address, so raw addresses are never stored. */
export function hashIdentifier(value: string, salt = process.env.AUTH_SECRET ?? ""): string {
  return createHash("sha256").update(`${salt}:${value}`).digest("hex").slice(0, 32);
}
