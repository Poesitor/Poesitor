import type { Metadata } from "next";

// Site-wide constants. VERCEL_PROJECT_PRODUCTION_URL is set by Vercel at build
// time and follows the project's production domain, so adding a custom domain
// on Vercel updates canonical URLs, the sitemap and the feeds with no code change.
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const site = {
  name: "Poesitor",
  author: "Abdulazeem Bakare",
  title: "Poesitor by Abdulazeem Bakare",
  description:
    "The adventures of the Poesitor. Abdulazeem Bakare writes about software, AI, business, hardware, music, art, animation and guitars.",
  url: productionHost ? `https://${productionHost}` : "http://localhost:3000",
} as const;

export function absoluteUrl(path: string): string {
  return new URL(path, site.url).toString();
}

type PageMetadataInput = {
  path: string;
  /** Omit on the home page to use the site title. */
  title?: string;
  description: string;
  feed?: { url: string; title: string };
  openGraph?: NonNullable<Metadata["openGraph"]>;
};

/**
 * Canonical URL, feed link and Open Graph tags for one page. Next.js replaces
 * `alternates` and `openGraph` from the layout instead of merging them, so
 * every page sets all of them through here.
 */
export function pageMetadata({ path, title, description, feed, openGraph }: PageMetadataInput): Metadata {
  return {
    ...(title ? { title } : {}),
    description,
    alternates: {
      canonical: path,
      types: { "application/rss+xml": [feed ?? { url: "/feed.xml", title: site.title }] },
    },
    openGraph: {
      siteName: site.name,
      locale: "en",
      type: "website",
      url: path,
      title: title ?? site.title,
      description,
      ...openGraph,
    },
    twitter: {
      card: "summary_large_image",
      title: title ?? site.title,
      description,
    },
  };
}
