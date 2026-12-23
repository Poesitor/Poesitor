import { mergeAttributes, Node } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import { Placeholder } from "@tiptap/extensions";
import { ReactNodeViewRenderer } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import GalleryView from "./GalleryView";
import ImageView from "./ImageView";
import LinkCardView from "./LinkCardView";

// The editor's schema. Every node here must also be handled in
// components/content/Doc.tsx, which renders posts for readers.

const jsonAttribute = (fallback: unknown) => ({ default: fallback, rendered: false });

export const ImageNode = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: { default: null },
      height: { default: null },
      blurDataUrl: jsonAttribute(null),
      caption: { default: "" },
    };
  },
  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
});

export const GalleryNode = Node.create({
  name: "gallery",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return { images: jsonAttribute([]) };
  },
  parseHTML() {
    return [{ tag: "div[data-gallery]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-gallery": "" })];
  },
  addNodeView() {
    return ReactNodeViewRenderer(GalleryView);
  },
});

export const LinkCardNode = Node.create({
  name: "linkCard",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      url: { default: "" },
      title: { default: "" },
      description: { default: "" },
      siteName: { default: "" },
      image: jsonAttribute(null),
    };
  },
  parseHTML() {
    return [{ tag: "div[data-link-card]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-link-card": "" })];
  },
  addNodeView() {
    return ReactNodeViewRenderer(LinkCardView);
  },
});

export function editorExtensions(placeholder: string) {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      link: {
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        HTMLAttributes: { rel: null, target: null },
      },
    }),
    Placeholder.configure({ placeholder }),
    ImageNode.configure({ inline: false, allowBase64: false }),
    Youtube.configure({ nocookie: true, controls: true, width: 640, height: 360 }),
    GalleryNode,
    LinkCardNode,
  ];
}
