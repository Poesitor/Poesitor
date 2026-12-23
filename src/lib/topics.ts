import type { CSSProperties } from "react";

export type Topic = {
  id: number;
  slug: string;
  name: string;
  description: string;
  accent: { light: string; dark: string };
};

/** URL segments a topic slug can't take, because a page already lives there. */
export const RESERVED_SLUGS = new Set([
  "about",
  "admin",
  "api",
  "feed.xml",
  "projects",
  "robots.txt",
  "rss",
  "sitemap.xml",
  "uploads",
  "work-with-me",
  "opengraph-image",
]);

export const HEX_COLOR = /^#[0-9a-f]{6}$/i;

// Sets the topic's colours on an element. globals.css turns them into
// --accent (light or dark), which the `accent` colour utilities read.
export function accentStyle(topic: Pick<Topic, "accent">): CSSProperties {
  return {
    "--accent-light": topic.accent.light,
    "--accent-dark": topic.accent.dark,
  } as CSSProperties;
}
