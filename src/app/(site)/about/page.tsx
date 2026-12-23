import type { Metadata } from "next";
import Doc from "@/components/content/Doc";
import { getPage, isEmptyDoc } from "@/lib/content";
import { pageMetadata, site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: "/about",
  title: "About",
  description: `About ${site.author}, the Poesitor.`,
});

export default async function AboutPage() {
  const content = await getPage("about");

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold tracking-tight">About</h1>
        <p className="text-lg leading-relaxed text-balance">
          <dfn className="font-semibold not-italic">poesitor</dfn> <span className="text-muted">(n.)</span> a person
          who creates or arranges poetic or creative works with skill and artistry. From Latin <i>poesis</i>,
          &ldquo;poetry, creation&rdquo;, and <i>-sitor</i>, one who does, as in <i>compositor</i>.
        </p>
      </header>
      {content && !isEmptyDoc(content) ? (
        <div className="prose prose-neutral max-w-none dark:prose-invert sm:prose-lg">
          <Doc doc={content} />
        </div>
      ) : (
        <p className="text-muted">I&apos;m {site.author}. More about me soon.</p>
      )}
    </div>
  );
}
