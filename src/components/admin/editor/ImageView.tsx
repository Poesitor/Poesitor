"use client";

import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";

export default function ImageView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const { src, alt, caption, width, height } = node.attrs as {
    src: string;
    alt: string;
    caption: string;
    width: number | null;
    height: number | null;
  };

  return (
    <NodeViewWrapper className={`editor-block ${selected ? "is-selected" : ""}`} data-drag-handle>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={width ?? undefined} height={height ?? undefined} />
      <div className="editor-block-fields" contentEditable={false}>
        <label>
          <span>Alt text</span>
          <input
            value={alt ?? ""}
            onChange={(event) => updateAttributes({ alt: event.target.value })}
            placeholder="What the picture shows, for people who can't see it"
          />
        </label>
        <label>
          <span>Caption</span>
          <input
            value={caption ?? ""}
            onChange={(event) => updateAttributes({ caption: event.target.value })}
            placeholder="Optional, shown under the image"
          />
        </label>
        <button type="button" className="editor-remove" onClick={deleteNode}>
          Remove image
        </button>
      </div>
    </NodeViewWrapper>
  );
}
