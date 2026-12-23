import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { getDb } from "@/db";
import { publishDuePosts } from "@/lib/admin/posts";
import { TAGS } from "@/lib/content";

// Called every 15 minutes by .github/workflows/publish-scheduled.yml to put
// scheduled posts live. Safe to call any number of times.

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(request: Request) {
  if (!authorized(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const published = await publishDuePosts(getDb());
  if (published.length > 0) revalidateTag(TAGS.posts, { expire: 0 });
  return Response.json({ published: published.map((post) => post.path) });
}
