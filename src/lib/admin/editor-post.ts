import type { DocNode } from "@/lib/doc/types";
import type { AdminPost } from "./posts";

/** A post as the editor sees it: plain JSON, safe to send to the browser. */
export type EditorPost = {
  id: number;
  title: string;
  slug: string;
  topicId: number;
  topicSlug: string;
  excerpt: string;
  tags: string[];
  content: DocNode;
  status: "draft" | "scheduled" | "published";
  publishAt: string | null;
  publishedAt: string | null;
  updatedAt: string;
};

export function toEditorPost(post: AdminPost): EditorPost {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    topicId: post.topicId,
    topicSlug: post.topicSlug,
    excerpt: post.excerpt,
    tags: post.tags,
    content: post.content,
    status: post.status,
    publishAt: post.publishAt?.toISOString() ?? null,
    publishedAt: post.publishedAt?.toISOString() ?? null,
    updatedAt: post.updatedAt.toISOString(),
  };
}
