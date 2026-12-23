import { Fragment, type ReactNode } from "react";
import { nodeText, slugify } from "@/lib/doc/text";
import type { DocNode, ImageAttrs, LinkCardAttrs, Mark } from "@/lib/doc/types";
import { safeHref, safeImageSrc, youtubeEmbedUrl } from "@/lib/doc/urls";
import CodeBlock from "./CodeBlock";
import Gallery from "./Gallery";
import Picture from "./Picture";

// Renders the editor's JSON on the server. It is an allow-list: only the node
// and mark types handled below produce output, every URL is checked, and all
// text goes through React, which escapes it. Nothing is injected as raw HTML
// except Shiki's highlighted code, which Shiki escapes itself.

type Context = { headingIds: Map<string, number> };

export default function Doc({ doc }: { doc: DocNode }) {
  const context: Context = { headingIds: new Map() };
  return <>{renderChildren(doc, context)}</>;
}

function renderChildren(node: DocNode, context: Context): ReactNode[] {
  return (node.content ?? []).map((child, index) => renderNode(child, context, index));
}

function renderNode(node: DocNode, context: Context, key: number): ReactNode {
  const children = () => renderChildren(node, context);

  switch (node.type) {
    case "text":
      return <Fragment key={key}>{applyMarks(node.text ?? "", node.marks ?? [])}</Fragment>;
    case "paragraph":
      return <p key={key}>{children()}</p>;
    case "heading": {
      // The page title is the only h1, so body headings run h2 to h4.
      const level = Math.min(4, Math.max(2, Number(node.attrs?.level) || 2));
      const Tag = `h${level}` as "h2" | "h3" | "h4";
      const id = uniqueHeadingId(nodeText(node), context);
      return (
        <Tag key={key} id={id}>
          <a href={`#${id}`} className="heading-link">
            {children()}
          </a>
        </Tag>
      );
    }
    case "bulletList":
      return <ul key={key}>{children()}</ul>;
    case "orderedList": {
      const start = Number(node.attrs?.start) || 1;
      return (
        <ol key={key} start={start > 1 ? start : undefined}>
          {children()}
        </ol>
      );
    }
    case "listItem":
      return <li key={key}>{children()}</li>;
    case "blockquote":
      return <blockquote key={key}>{children()}</blockquote>;
    case "codeBlock":
      return <CodeBlock key={key} code={nodeText(node)} language={String(node.attrs?.language ?? "")} />;
    case "horizontalRule":
      return <hr key={key} />;
    case "hardBreak":
      return <br key={key} />;
    case "image": {
      const image = toImage(node.attrs);
      if (!image) return null;
      const caption = typeof node.attrs?.caption === "string" ? node.attrs.caption.trim() : "";
      return (
        <figure key={key}>
          <Picture image={image} />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      );
    }
    case "youtube": {
      const src = youtubeEmbedUrl(node.attrs?.src);
      if (!src) return null;
      return (
        <div key={key} className="embed">
          <iframe
            src={src}
            title={typeof node.attrs?.title === "string" && node.attrs.title ? node.attrs.title : "YouTube video"}
            loading="lazy"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      );
    }
    case "gallery": {
      const images = Array.isArray(node.attrs?.images)
        ? node.attrs.images.map((image) => toImage(image)).filter((image): image is ImageAttrs => image !== null)
        : [];
      if (images.length === 0) return null;
      return <Gallery key={key} images={images} />;
    }
    case "linkCard": {
      const card = toLinkCard(node.attrs);
      if (!card) return null;
      return <LinkCard key={key} card={card} />;
    }
    default:
      // Unknown blocks are skipped, but their text isn't lost.
      return node.content ? <Fragment key={key}>{children()}</Fragment> : null;
  }
}

function applyMarks(text: string, marks: Mark[]): ReactNode {
  let output: ReactNode = text;
  // Code goes innermost so bold or links can wrap it.
  const ordered = [...marks].sort((a, b) => (a.type === "code" ? -1 : b.type === "code" ? 1 : 0));
  for (const mark of ordered) {
    switch (mark.type) {
      case "code":
        output = <code>{output}</code>;
        break;
      case "bold":
        output = <strong>{output}</strong>;
        break;
      case "italic":
        output = <em>{output}</em>;
        break;
      case "strike":
        output = <s>{output}</s>;
        break;
      case "underline":
        output = <u>{output}</u>;
        break;
      case "link": {
        const href = safeHref(mark.attrs?.href);
        if (href) output = <a href={href}>{output}</a>;
        break;
      }
    }
  }
  return output;
}

function uniqueHeadingId(text: string, context: Context): string {
  const base = slugify(text) || "section";
  const seen = context.headingIds.get(base) ?? 0;
  context.headingIds.set(base, seen + 1);
  return seen === 0 ? base : `${base}-${seen + 1}`;
}

function toNumber(value: unknown): number | null {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : null;
}

export function toImage(value: unknown): ImageAttrs | null {
  if (!value || typeof value !== "object") return null;
  const attrs = value as Record<string, unknown>;
  const src = safeImageSrc(attrs.src);
  if (!src) return null;
  const blur = typeof attrs.blurDataUrl === "string" && attrs.blurDataUrl.startsWith("data:image/") ? attrs.blurDataUrl : null;
  return {
    src,
    alt: typeof attrs.alt === "string" ? attrs.alt : "",
    width: toNumber(attrs.width),
    height: toNumber(attrs.height),
    blurDataUrl: blur,
  };
}

function toLinkCard(value: unknown): LinkCardAttrs | null {
  if (!value || typeof value !== "object") return null;
  const attrs = value as Record<string, unknown>;
  const url = safeHref(attrs.url);
  if (!url || !/^https?:/.test(url)) return null;
  const text = (field: unknown) => (typeof field === "string" ? field.trim() : "");
  return {
    url,
    title: text(attrs.title) || url,
    description: text(attrs.description),
    siteName: text(attrs.siteName) || new URL(url).hostname.replace(/^www\./, ""),
    image: toImage(attrs.image),
  };
}

function LinkCard({ card }: { card: LinkCardAttrs }) {
  return (
    <a href={card.url} className="link-card not-prose">
      {card.image && (
        <span className="link-card-image">
          <Picture image={card.image} sizes="(min-width: 640px) 200px, 100vw" />
        </span>
      )}
      <span className="link-card-text">
        <span className="link-card-site">{card.siteName}</span>
        <span className="link-card-title">{card.title}</span>
        {card.description && <span className="link-card-description">{card.description}</span>}
      </span>
    </a>
  );
}
