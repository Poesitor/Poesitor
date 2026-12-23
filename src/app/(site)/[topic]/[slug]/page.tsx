import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import PostView from "@/components/PostView";
import { findRedirect, getPublishedPost, getPublishedPosts, getTopic, getTopics, postPath } from "@/lib/content";
import { absoluteUrl, pageMetadata, site } from "@/lib/site";

export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  if (posts.length > 0) return posts.map((post) => ({ topic: post.topic, slug: post.slug }));
  // With cacheComponents this must return at least one entry. Before the first
  // post is published, a placeholder path that renders the 404 page fills in.
  const [first] = await getTopics();
  return [{ topic: first?.slug ?? "software", slug: "first-post-coming-soon" }];
}

export async function generateMetadata({ params }: PageProps<"/[topic]/[slug]">): Promise<Metadata> {
  const { topic: topicSlug, slug } = await params;
  const [post, topic] = await Promise.all([getPublishedPost(topicSlug, slug), getTopic(topicSlug)]);
  if (!post || !topic) return {};
  return pageMetadata({
    path: postPath(post),
    title: post.title,
    description: post.excerpt,
    openGraph: {
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      authors: [site.author],
      section: topic.name,
      tags: post.tags,
    },
  });
}

// params is awaited at the top, outside any Suspense boundary, so an unknown
// post is rejected before anything streams and the response is a real 404.
export default async function PostPage({ params }: PageProps<"/[topic]/[slug]">) {
  const { topic: topicSlug, slug } = await params;
  const [post, topic] = await Promise.all([getPublishedPost(topicSlug, slug), getTopic(topicSlug)]);

  if (!post || !topic) {
    // A renamed or moved post: send readers (and search engines) to where it lives now.
    const destination = await findRedirect(`/${topicSlug}/${slug}`);
    if (destination) permanentRedirect(destination);
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    url: absoluteUrl(postPath(post)),
    mainEntityOfPage: absoluteUrl(postPath(post)),
    articleSection: topic.name,
    keywords: post.tags.join(", ") || undefined,
    author: { "@type": "Person", name: site.author, url: site.url },
    publisher: { "@type": "Person", name: site.author, url: site.url },
  };

  return (
    <>
      <PostView post={post} topic={topic} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
