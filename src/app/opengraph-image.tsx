import { ogContentType, ogSize, socialCard } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = site.title;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return socialCard({
    kicker: site.name,
    title: "Notes from a poesitor: software, AI, business, hardware, music, art, animation and guitars.",
    accent: "#171717",
    footer: `by ${site.author}`,
  });
}
