import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { requireAdmin } from "@/lib/auth";

const links = [
  { href: "/admin", label: "Posts" },
  { href: "/admin/topics", label: "Topics" },
  { href: "/admin/pages/about", label: "About" },
  { href: "/admin/pages/work-with-me", label: "Work with me" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/inbox", label: "Inbox" },
];

// The nav is static. Everything inside the Suspense boundary waits for the
// session check, so no admin data renders for someone who isn't signed in.
// Each page and action checks again on its own as well.
async function Gate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-border">
        <nav aria-label="Admin" className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3 text-sm">
          <Link href="/admin" className="font-bold">
            Poesitor
          </Link>
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center hover:underline underline-offset-4">
              {link.label}
            </Link>
          ))}
          <span className="ml-auto flex items-center gap-4">
            <a href="/" className="hover:underline underline-offset-4" target="_blank">
              View site
            </a>
            <form action="/api/auth/logout" method="post">
              <button type="submit" className="inline-flex min-h-11 items-center hover:underline underline-offset-4">
                Sign out
              </button>
            </form>
          </span>
        </nav>
      </header>
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-5 py-8">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <Gate>{children}</Gate>
        </Suspense>
      </main>
    </>
  );
}
