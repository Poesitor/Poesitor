import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import PageEditor from "@/components/admin/PageEditor";
import { getDb } from "@/db";
import { pages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { EMPTY_DOC } from "@/lib/doc/types";

const PAGES = {
  about: {
    title: "About",
    hint: "Who you are and what you write about. Shown at /about.",
  },
  "work-with-me": {
    title: "Work with me",
    hint: "The words above the contact form at /work-with-me: what kind of work you take on and how to reach you.",
  },
} as const;

export const metadata = { title: "Edit page" };

export default async function EditPage({ params }: PageProps<"/admin/pages/[key]">) {
  await requireAdmin();
  const { key } = await params;
  if (!(key in PAGES)) notFound();
  const pageKey = key as keyof typeof PAGES;
  const [row] = await getDb().select().from(pages).where(eq(pages.key, pageKey)).limit(1);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{PAGES[pageKey].title}</h1>
        <p className="mt-1 text-muted">{PAGES[pageKey].hint}</p>
      </div>
      <PageEditor key={pageKey} pageKey={pageKey} initial={row?.content ?? EMPTY_DOC} label={`${PAGES[pageKey].title} page`} />
    </div>
  );
}
