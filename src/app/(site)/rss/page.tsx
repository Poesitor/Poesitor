import type { Metadata } from "next";
import CopyButton from "@/components/CopyButton";
import { getPublishedPosts, getTopics } from "@/lib/content";
import { absoluteUrl, pageMetadata, site } from "@/lib/site";
import { accentStyle, type Topic } from "@/lib/topics";

// The page people reach from the footer's RSS link. Browsers show a raw feed
// as code (and no longer run XSLT stylesheets that could dress it up), so
// this explains RSS and lists the feed addresses to paste into a reader.

export const metadata: Metadata = pageMetadata({
  path: "/rss",
  title: "Follow by RSS",
  description: `Follow ${site.name} in a feed reader: every post, or only the topics you want.`,
});

const buttonClass =
  "inline-flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-medium hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function Feed({ name, description, path, topic }: { name: string; description: string; path: string; topic?: Topic }) {
  const url = absoluteUrl(path);
  return (
    <li
      data-accent={topic ? true : undefined}
      style={topic ? accentStyle(topic) : undefined}
      className="flex flex-col gap-2 py-5"
    >
      <h3 className="font-semibold text-accent">{name}</h3>
      <p className="text-muted">{description}</p>
      <div className="flex flex-wrap items-center gap-3">
        <code className="select-all break-all rounded-md border border-border px-2 py-1 text-sm">{url}</code>
        <CopyButton text={url} label={`Copy the ${name} feed address`} className={buttonClass} />
      </div>
    </li>
  );
}

export default async function RssPage() {
  const [posts, topics] = await Promise.all([getPublishedPosts(), getTopics()]);
  const topicsWithPosts = topics.filter((topic) => posts.some((post) => post.topic === topic.slug));

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Follow by RSS</h1>
        <p className="text-lg leading-relaxed text-balance">
          A feed reader gathers new posts from the sites you follow into one place. You don&apos;t need an account
          here or to give your email, and you can stop following at any time.
        </p>
      </header>

      <section aria-labelledby="how" className="flex flex-col gap-3">
        <h2 id="how" className="text-sm font-semibold uppercase tracking-wider text-muted">
          How to follow
        </h2>
        <ol className="flex list-decimal flex-col gap-2 pl-5 leading-relaxed">
          <li>
            Get a feed reader. Feedly and Inoreader work in a browser and on phones, and NetNewsWire is free on
            Apple devices.
          </li>
          <li>Copy one of the addresses below.</li>
          <li>Paste it where your reader asks for a feed or a site to follow.</li>
        </ol>
        <p className="text-muted">Most readers also find the feed if you paste just {site.url.replace(/^https?:\/\//, "")}.</p>
      </section>

      <section aria-labelledby="feeds" className="flex flex-col">
        <h2 id="feeds" className="text-sm font-semibold uppercase tracking-wider text-muted">
          Feeds
        </h2>
        <ul className="divide-y divide-border">
          <Feed name="Everything" description="Every post, on every topic." path="/feed.xml" />
          {topicsWithPosts.map((topic) => (
            <Feed
              key={topic.slug}
              name={topic.name}
              description={topic.description}
              path={`/${topic.slug}/feed.xml`}
              topic={topic}
            />
          ))}
        </ul>
        {topicsWithPosts.length === 0 && (
          <p className="pt-2 text-sm text-muted">Each topic gets its own feed here once it has a post.</p>
        )}
      </section>
    </div>
  );
}
