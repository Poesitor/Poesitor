import { cacheLife, cacheTag } from "next/cache";
import { getPublishedPostsByTopic, getTopic, getTopics, TAGS } from "@/lib/content";
import { buildRss, rssResponse } from "@/lib/rss";
import { site } from "@/lib/site";

export async function generateStaticParams() {
  return (await getTopics()).map((topic) => ({ topic: topic.slug }));
}

async function feed(topicSlug: string): Promise<string | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.posts, TAGS.topics);
  const topic = await getTopic(topicSlug);
  if (!topic) return null;
  return buildRss({
    title: `${topic.name} · ${site.title}`,
    description: topic.description,
    path: `/${topic.slug}`,
    feedPath: `/${topic.slug}/feed.xml`,
    posts: await getPublishedPostsByTopic(topic.slug),
  });
}

export async function GET(_request: Request, { params }: RouteContext<"/[topic]/feed.xml">) {
  const xml = await feed((await params).topic);
  if (!xml) return new Response("Not found", { status: 404 });
  return rssResponse(xml);
}
