import { asc } from "drizzle-orm";
import { notFound } from "next/navigation";
import PostEditor from "@/components/admin/PostEditor";
import { getDb } from "@/db";
import { topics } from "@/db/schema";
import { toEditorPost } from "@/lib/admin/editor-post";
import { getAdminPost } from "@/lib/admin/posts";
import { requireAdmin } from "@/lib/auth";
import { site } from "@/lib/site";

export const metadata = { title: "Edit post" };

export default async function EditPostPage({ params }: PageProps<"/admin/posts/[id]">) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const db = getDb();
  const [post, topicRows] = await Promise.all([
    getAdminPost(db, id),
    db.select().from(topics).orderBy(asc(topics.position), asc(topics.id)),
  ]);
  if (!post) notFound();

  return (
    <PostEditor
      key={post.id}
      initial={toEditorPost(post)}
      topics={topicRows.map((topic) => ({ id: topic.id, slug: topic.slug, name: topic.name }))}
      siteUrl={site.url}
    />
  );
}
