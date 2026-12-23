import type { MetadataRoute } from "next";
import { getPublishedPosts, getTopics, postPath } from "@/lib/content";
import { absoluteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, allTopics] = await Promise.all([getPublishedPosts(), getTopics()]);
  const topics = allTopics.filter((topic) => posts.some((post) => post.topic === topic.slug));

  return [
    { url: absoluteUrl("/"), lastModified: posts[0]?.date },
    { url: absoluteUrl("/about") },
    { url: absoluteUrl("/projects") },
    { url: absoluteUrl("/work-with-me") },
    ...topics.map((topic) => ({
      url: absoluteUrl(`/${topic.slug}`),
      lastModified: posts.find((post) => post.topic === topic.slug)?.date,
    })),
    ...posts.map((post) => ({
      url: absoluteUrl(postPath(post)),
      lastModified: post.updated ?? post.date,
    })),
  ];
}
