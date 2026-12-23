import { postPath, type PostSummary } from "./content";
import { absoluteUrl, site } from "./site";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

type Feed = {
  title: string;
  description: string;
  /** The page the feed belongs to, e.g. "/" or "/music". */
  path: string;
  /** The feed's own path, e.g. "/feed.xml". */
  feedPath: string;
  posts: PostSummary[];
};

export function buildRss({ title, description, path, feedPath, posts }: Feed): string {
  const items = posts
    .map((post) => {
      const url = absoluteUrl(postPath(post));
      const lines = [
        `<title>${escapeXml(post.title)}</title>`,
        `<link>${url}</link>`,
        `<guid isPermaLink="true">${url}</guid>`,
        `<description>${escapeXml(post.excerpt)}</description>`,
        `<pubDate>${new Date(post.date).toUTCString()}</pubDate>`,
        `<dc:creator>${escapeXml(site.author)}</dc:creator>`,
        ...post.tags.map((tag) => `<category>${escapeXml(tag)}</category>`),
      ];
      return `    <item>\n${lines.map((line) => `      ${line}`).join("\n")}\n    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${absoluteUrl(path)}</link>
    <description>${escapeXml(description)}</description>
    <language>en</language>
    <atom:link href="${absoluteUrl(feedPath)}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}

export function rssResponse(xml: string): Response {
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
