import type { Metadata } from "next";
import Link from "next/link";
import PostList from "@/components/PostList";
import { getPublishedPosts, getTopics } from "@/lib/content";
import { pageMetadata, site } from "@/lib/site";
import { accentStyle } from "@/lib/topics";

export const metadata: Metadata = pageMetadata({ path: "/", description: site.description });

export default async function Home() {
  const [posts, topics] = await Promise.all([getPublishedPosts(), getTopics()]);
  const topicsWithPosts = topics.filter((topic) => posts.some((post) => post.topic === topic.slug));

  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col gap-4">
        <h1 className="sr-only">{site.title}</h1>
        <p className="text-lg leading-relaxed text-balance">
          <dfn className="font-semibold not-italic">poesitor</dfn> <span className="text-muted">(n.)</span>{" "}
          a person who creates or arranges poetic or creative works with skill and artistry.
        </p>
        <p className="text-muted">Writing by Abdulazeem Bakare.</p>
        {topicsWithPosts.length > 0 && (
          <nav aria-label="Topics">
            <ul className="flex flex-wrap gap-2">
              {topicsWithPosts.map((topic) => (
                <li key={topic.slug} data-accent style={accentStyle(topic)}>
                  <Link
                    href={`/${topic.slug}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium text-accent hover:border-accent"
                  >
                    {topic.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </section>

      <section aria-labelledby="latest" className="flex flex-col gap-2">
        <h2 id="latest" className="text-sm font-semibold uppercase tracking-wider text-muted">
          Latest
        </h2>
        {posts.length > 0 ? (
          <PostList posts={posts} topics={topics} headingLevel="h3" />
        ) : (
          <p className="py-6 text-muted">The first post is on its way.</p>
        )}
      </section>
    </div>
  );
}
