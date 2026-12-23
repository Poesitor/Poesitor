import type { PostSummary } from "@/lib/content";
import { formatDate } from "@/lib/format";

type Props = {
  post: PostSummary;
  showAuthor?: boolean;
};

const PostMeta = ({ post, showAuthor = false }: Props) => {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
      {showAuthor && (
        <>
          <span>By Abdulazeem Bakare</span>
          <span aria-hidden="true">·</span>
        </>
      )}
      <time dateTime={post.date}>{formatDate(post.date)}</time>
      {post.updated && (
        <>
          <span aria-hidden="true">·</span>
          <span>
            Updated <time dateTime={post.updated}>{formatDate(post.updated)}</time>
          </span>
        </>
      )}
      <span aria-hidden="true">·</span>
      <span>{post.readingMinutes} min read</span>
      {post.draft && (
        <span className="rounded border border-current px-1.5 text-xs font-semibold uppercase tracking-wide">
          Draft
        </span>
      )}
    </p>
  );
};

export default PostMeta;
