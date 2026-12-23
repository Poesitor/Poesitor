// Every URL that comes out of a document goes through one of these, so a
// `javascript:` link or an embed from an unexpected site can never render.

/** Links: web, email, or a path on this site. Anything else is dropped. */
export function safeHref(href: unknown): string | null {
  if (typeof href !== "string") return null;
  const value = href.trim();
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (value.startsWith("#")) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:" || url.protocol === "mailto:") {
      return url.toString();
    }
  } catch {
    // Not a URL.
  }
  return null;
}

/** Images: our own uploads (a site path) or any https URL. */
export function safeImageSrc(src: unknown): string | null {
  if (typeof src !== "string") return null;
  const value = src.trim();
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return url.toString();
  } catch {
    // Not a URL.
  }
  return null;
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * Any YouTube link (watch, youtu.be, shorts, embed) as a privacy-friendly
 * youtube-nocookie embed URL, keeping the start time. null if it isn't YouTube.
 */
export function youtubeEmbedUrl(input: unknown): string | null {
  if (typeof input !== "string") return null;
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\.|^m\./, "");
  let id: string | null = null;
  if (host === "youtu.be") {
    id = url.pathname.slice(1).split("/")[0];
  } else if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    const [first, second] = url.pathname.split("/").filter(Boolean);
    if (first === "watch") id = url.searchParams.get("v");
    else if (first === "embed" || first === "shorts" || first === "live") id = second ?? null;
  }
  if (!id || !YOUTUBE_ID.test(id)) return null;

  const start = url.searchParams.get("start") ?? url.searchParams.get("t");
  const seconds = start ? parseStart(start) : 0;
  return `https://www.youtube-nocookie.com/embed/${id}${seconds > 0 ? `?start=${seconds}` : ""}`;
}

function parseStart(value: string): number {
  if (/^\d+$/.test(value)) return Number(value);
  const match = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!match) return 0;
  const [, h = "0", m = "0", s = "0"] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}
