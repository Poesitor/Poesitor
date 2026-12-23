// The editor's document format: ProseMirror/Tiptap JSON. Posts, pages and the
// renderer all share these types. Only the node and mark types listed in
// render.tsx are ever rendered; anything else is ignored.

export type Mark = {
  type: string;
  attrs?: Record<string, unknown>;
};

export type DocNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNode[];
  marks?: Mark[];
  text?: string;
};

export type ImageAttrs = {
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
  blurDataUrl: string | null;
};

export type LinkCardAttrs = {
  url: string;
  title: string;
  description: string;
  siteName: string;
  image: ImageAttrs | null;
};

export const EMPTY_DOC: DocNode = { type: "doc", content: [{ type: "paragraph" }] };
