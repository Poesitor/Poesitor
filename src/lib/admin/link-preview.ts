import type { ImageAttrs, LinkCardAttrs } from "@/lib/doc/types";
import { safeFetch } from "./safe-fetch";

// Reads a page's title, description and preview image (Open Graph tags) once,
// when the link is pasted into the editor. The result is saved in the post,
// so readers never trigger a fetch and a card can't break later.

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[entity.toLowerCase()] ?? match;
  });
}

function attributes(tag: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const match of tag.matchAll(/([a-zA-Z_:.-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
    result[match[1].toLowerCase()] = decodeEntities(match[3] ?? match[4] ?? match[5] ?? "");
  }
  return result;
}

export type PagePreview = { title: string; description: string; siteName: string; imageUrl: string | null };

/** The preview fields from a page's HTML <head>. */
export function parsePreview(html: string, pageUrl: URL): PagePreview {
  const head = html.slice(0, 200_000);
  const meta = new Map<string, string>();
  for (const [tag] of head.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = attributes(tag);
    const key = (attrs.property ?? attrs.name ?? "").toLowerCase();
    if (key && attrs.content && !meta.has(key)) meta.set(key, attrs.content.trim());
  }
  const titleTag = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const clip = (text: string, length: number) => (text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text);

  const rawImage = meta.get("og:image") ?? meta.get("og:image:url") ?? meta.get("twitter:image") ?? null;
  let imageUrl: string | null = null;
  if (rawImage) {
    try {
      const resolved = new URL(rawImage, pageUrl);
      if (resolved.protocol === "https:" || resolved.protocol === "http:") imageUrl = resolved.toString();
    } catch {
      // Ignore a broken image URL.
    }
  }

  return {
    title: clip(meta.get("og:title") ?? meta.get("twitter:title") ?? decodeEntities(titleTag?.trim() ?? ""), 200),
    description: clip(meta.get("og:description") ?? meta.get("twitter:description") ?? meta.get("description") ?? "", 300),
    siteName: clip(meta.get("og:site_name") ?? pageUrl.hostname.replace(/^www\./, ""), 80),
    imageUrl,
  };
}

/** Fetches the page and, if it has one, copies its preview image into our own storage. */
export async function fetchLinkCard(
  rawUrl: string,
  storeImage: (body: Buffer, contentType: string, name: string) => Promise<ImageAttrs>,
): Promise<LinkCardAttrs> {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    throw new Error("That doesn't look like a link. Paste the full address, starting with https://.");
  }
  const page = await safeFetch(url.toString(), { maxBytes: 1_000_000, accept: "text/html,application/xhtml+xml" });
  if (!page.contentType.includes("html")) {
    return { url: page.url.toString(), title: page.url.toString(), description: "", siteName: page.url.hostname, image: null };
  }
  const preview = parsePreview(page.body.toString("utf8"), page.url);

  let image: ImageAttrs | null = null;
  if (preview.imageUrl) {
    try {
      const file = await safeFetch(preview.imageUrl, { maxBytes: 4_000_000, accept: "image/*" });
      image = await storeImage(file.body, file.contentType, `link-${page.url.hostname}`);
      image.alt = "";
    } catch {
      // A card without an image is still useful.
    }
  }

  return {
    url: url.toString(),
    title: preview.title || url.toString(),
    description: preview.description,
    siteName: preview.siteName,
    image,
  };
}
