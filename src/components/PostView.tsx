import Link from "next/link";
import Doc from "@/components/content/Doc";
import ShareButtons from "@/components/ShareButtons";
import type { Post } from "@/lib/content";
import { postPath } from "@/lib/content";
import { absoluteUrl } from "@/lib/site";
import { accentStyle, type Topic } from "@/lib/topics";
import PostMeta from "./PostMeta";

/** A whole post: used by the public post page and by the admin preview. */
export default function PostView({ post, topic, preview = false }: { post: Post; topic: Topic; preview?: boolean }) {
  return (
    <article data-accent style={accentStyle(topic)} className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <Link href={`/${topic.slug}`} className="self-start text-sm font-semibold text-accent hover:underline">
          {topic.name}
        </Link>
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-balance sm:text-4xl">{post.title}</h1>
        <PostMeta post={post} showAuthor />
      </header>

      <div className="prose prose-neutral max-w-none dark:prose-invert sm:prose-lg">
        <Doc doc={post.content} />
      </div>

      <footer className="flex flex-col gap-6 border-t border-border pt-6">
        {post.tags.length > 0 && (
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted" aria-label="Tags">
            {post.tags.map((tag) => (
              <li key={tag}>#{tag}</li>
            ))}
          </ul>
        )}
        {!preview && <ShareButtons url={absoluteUrl(postPath(post))} title={post.title} />}
        <Link href={`/${topic.slug}`} className="self-start font-medium text-accent hover:underline">
          More in {topic.name} →
        </Link>
      </footer>
    </article>
  );
}
