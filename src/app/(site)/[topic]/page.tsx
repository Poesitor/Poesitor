import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PostList from "@/components/PostList";
import { getPublishedPostsByTopic, getTopic, getTopics } from "@/lib/content";
import { pageMetadata, site } from "@/lib/site";
import { accentStyle } from "@/lib/topics";

export async function generateStaticParams() {
  return (await getTopics()).map((topic) => ({ topic: topic.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[topic]">): Promise<Metadata> {
  const topic = await getTopic((await params).topic);
  if (!topic) return {};
  return pageMetadata({
    path: `/${topic.slug}`,
    title: topic.name,
    description: topic.description,
    feed: { url: `/${topic.slug}/feed.xml`, title: `${topic.name} · ${site.title}` },
  });
}

// params is awaited at the top, outside any Suspense boundary, so an unknown
// topic is rejected before anything streams and the response is a real 404.
export default async function TopicPage({ params }: PageProps<"/[topic]">) {
  const topic = await getTopic((await params).topic);
  if (!topic) notFound();
  const [posts, topics] = await Promise.all([getPublishedPostsByTopic(topic.slug), getTopics()]);

  return (
    <div data-accent style={accentStyle(topic)} className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <span aria-hidden="true" className="block h-1 w-10 rounded-full bg-accent" />
        <h1 className="text-3xl font-bold tracking-tight">{topic.name}</h1>
        <p className="text-lg text-muted">{topic.description}</p>
      </header>
      {posts.length > 0 ? (
        <PostList posts={posts} topics={topics} headingLevel="h2" showTopic={false} />
      ) : (
        <p className="py-6 text-muted">Nothing here yet.</p>
      )}
    </div>
  );
}
