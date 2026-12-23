import { getPublishedPost, getTopic } from "@/lib/content";
import { ogContentType, ogSize, socialCard } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = "The post's title on a card in its topic's colour";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ topic: string; slug: string }> }) {
  const { topic: topicSlug, slug } = await params;
  const [post, topic] = await Promise.all([getPublishedPost(topicSlug, slug), getTopic(topicSlug)]);
  if (!post || !topic) {
    return socialCard({ kicker: site.name, title: site.title, accent: "#171717", footer: site.url.replace(/^https?:\/\//, "") });
  }
  return socialCard({
    kicker: topic.name,
    title: post.title,
    accent: topic.accent.light,
    footer: `${site.title} · ${post.readingMinutes} min read`,
  });
}
