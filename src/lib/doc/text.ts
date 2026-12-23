import type { DocNode } from "./types";

const WORDS_PER_MINUTE = 220;
const BLOCK_TYPES = new Set([
  "paragraph",
  "heading",
  "blockquote",
  "codeBlock",
  "listItem",
  "bulletList",
  "orderedList",
  "linkCard",
]);

/** The text inside one node, with hard breaks as newlines. */
export function nodeText(node: DocNode): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  return (node.content ?? []).map(nodeText).join("");
}

/** The readable text of a whole document, one block per paragraph. For AI prompts and word counts. */
export function plainText(doc: DocNode): string {
  const blocks: string[] = [];
  const walk = (node: DocNode) => {
    if (node.type === "linkCard") {
      const { title, url } = (node.attrs ?? {}) as { title?: string; url?: string };
      blocks.push([title, url].filter(Boolean).join(" "));
      return;
    }
    if (BLOCK_TYPES.has(node.type) && !node.content?.some((child) => BLOCK_TYPES.has(child.type))) {
      const text = nodeText(node).trim();
      if (text) blocks.push(text);
      return;
    }
    node.content?.forEach(walk);
  };
  walk(doc);
  return blocks.join("\n\n");
}

export function readingMinutes(doc: DocNode): number {
  const words = plainText(doc).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

/** Lowercase words joined by hyphens, for URLs and heading anchors. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
