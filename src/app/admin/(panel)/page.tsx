import { asc } from "drizzle-orm";
import Link from "next/link";
import { getDb } from "@/db";
import { topics as topicsTable } from "@/db/schema";
import { listAdminPosts } from "@/lib/admin/posts";
import { requireAdmin } from "@/lib/auth";
import { createPostAction } from "../_actions/posts";

export const metadata = { title: "Posts" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function PostsPage() {
  await requireAdmin();
  const db = getDb();
  const [posts, topics] = await Promise.all([
    listAdminPosts(db),
    db.select().from(topicsTable).orderBy(asc(topicsTable.position), asc(topicsTable.id)),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Posts</h1>
        <form action={createPostAction} className="flex flex-wrap items-end gap-2">
          <label className="admin-field">
            <span>New post in</span>
            <select name="topicId" defaultValue={topics[0]?.id}>
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="admin-button admin-button-primary">
            Write a post
          </button>
        </form>
      </div>

      {posts.length === 0 ? (
        <p className="text-muted">No posts yet. Pick a topic and start writing.</p>
      ) : (
        <ul className="divide-y divide-border">
          {posts.map((post) => (
            <li key={post.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-4">
              <Link href={`/admin/posts/${post.id}`} className="min-w-0 flex-1 font-semibold hover:underline">
                {post.title || "Untitled"}
              </Link>
              <span className={`status-pill status-${post.status}`}>
                {post.status === "published" ? "Live" : post.status === "scheduled" ? "Scheduled" : "Draft"}
              </span>
              <span className="text-sm text-muted">
                {post.topicName} ·{" "}
                {post.status === "scheduled" && post.publishAt
                  ? `goes live ${dateFormat.format(post.publishAt)}`
                  : post.status === "published" && post.publishedAt
                    ? `published ${dateFormat.format(post.publishedAt)}`
                    : `edited ${dateFormat.format(post.updatedAt)}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
