import { cacheLife, cacheTag } from "next/cache";
import { getPublishedPosts, TAGS } from "@/lib/content";
import { buildRss, rssResponse } from "@/lib/rss";
import { site } from "@/lib/site";

async function feed() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.posts);
  return buildRss({
    title: site.title,
    description: site.description,
    path: "/",
    feedPath: "/feed.xml",
    posts: await getPublishedPosts(),
  });
}

export async function GET() {
  return rssResponse(await feed());
}
