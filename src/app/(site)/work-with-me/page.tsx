import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import Doc from "@/components/content/Doc";
import { getPage, isEmptyDoc } from "@/lib/content";
import { pageMetadata, site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: "/work-with-me",
  title: "Work with me",
  description: `Hire ${site.author} or work together: jobs, freelance work and collaborations.`,
});

export default async function WorkWithMePage() {
  const content = await getPage("work-with-me");

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-bold tracking-tight">Work with me</h1>
      {content && !isEmptyDoc(content) ? (
        <div className="prose prose-neutral max-w-none dark:prose-invert sm:prose-lg">
          <Doc doc={content} />
        </div>
      ) : (
        <p className="text-lg leading-relaxed">
          I&apos;m open to jobs, freelance work and collaborations. Tell me what you have in mind and I&apos;ll get back to
          you.
        </p>
      )}
      <ContactForm />
    </div>
  );
}
