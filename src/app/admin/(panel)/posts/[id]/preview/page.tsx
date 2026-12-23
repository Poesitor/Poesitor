import Link from "next/link";
import { notFound } from "next/navigation";
import PostView from "@/components/PostView";
import { getDb } from "@/db";
import { topics } from "@/db/schema";
import { getAdminPost } from "@/lib/admin/posts";
import { requireAdmin } from "@/lib/auth";
import { toPostSummary, toTopic } from "@/lib/content";
import { eq } from "drizzle-orm";

export const metadata = { title: "Preview" };

/** The post exactly as readers will see it, drafts included. Only the admin can open this. */
export default async function PreviewPage({ params }: PageProps<"/admin/posts/[id]/preview">) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const db = getDb();
  const post = await getAdminPost(db, id);
  if (!post) notFound();
  const [topicRow] = await db.select().from(topics).where(eq(topics.id, post.topicId)).limit(1);

  return (
    <div className="flex flex-col gap-8">
      <p className="admin-alert">
        Preview{post.status !== "published" && " of an unpublished post"}.{" "}
        <Link href={`/admin/posts/${post.id}`} className="font-medium underline underline-offset-4">
          Back to editing
        </Link>
      </p>
      <PostView
        post={{ ...toPostSummary(post, post.topicSlug), title: post.title || "Untitled", content: post.content }}
        topic={toTopic(topicRow)}
        preview
      />
    </div>
  );
}
