import type { Metadata } from "next";
import Link from "next/link";
import SiteChrome from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <SiteChrome>
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
        <p className="text-muted">That page doesn&apos;t exist, or it has moved.</p>
        <Link href="/" className="self-start font-medium underline underline-offset-4">
          Go to the home page
        </Link>
      </div>
    </SiteChrome>
  );
}
