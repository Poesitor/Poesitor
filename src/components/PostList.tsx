import Link from "next/link";
import { postPath, type PostSummary } from "@/lib/content";
import { accentStyle, type Topic } from "@/lib/topics";
import PostMeta from "./PostMeta";

type Props = {
  posts: PostSummary[];
  topics: Topic[];
  /** The heading level for post titles, so the page keeps one heading order. */
  headingLevel: "h2" | "h3";
  showTopic?: boolean;
};

const PostList = ({ posts, topics, headingLevel: Heading, showTopic = true }: Props) => {
  return (
    <ul className="divide-y divide-border">
      {posts.map((post) => {
        const topic = topics.find((candidate) => candidate.slug === post.topic);
        return (
          <li key={post.id}>
            <article
              data-accent
              style={topic ? accentStyle(topic) : undefined}
              className="flex flex-col gap-2 py-6"
            >
              {showTopic && topic && (
                <Link
                  href={`/${topic.slug}`}
                  className="self-start text-sm font-semibold text-accent hover:underline"
                >
                  {topic.name}
                </Link>
              )}
              <Heading className="text-xl font-semibold leading-snug text-balance">
                <Link href={postPath(post)} className="hover:underline">
                  {post.title}
                </Link>
              </Heading>
              {post.excerpt && <p className="text-muted">{post.excerpt}</p>}
              <PostMeta post={post} />
            </article>
          </li>
        );
      })}
    </ul>
  );
};

export default PostList;
