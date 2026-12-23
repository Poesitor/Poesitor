"use client";

import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import type { ImageAttrs } from "@/lib/doc/types";

export default function LinkCardView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const { url, title, description, siteName, image } = node.attrs as {
    url: string;
    title: string;
    description: string;
    siteName: string;
    image: ImageAttrs | null;
  };

  return (
    <NodeViewWrapper className={`editor-block ${selected ? "is-selected" : ""}`} data-drag-handle>
      <div contentEditable={false} className="editor-block-fields">
        <p className="editor-block-label">Link card · {siteName}</p>
        <div className="editor-link-card">
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image.src} alt="" />
          )}
          <div>
            <label>
              <span>Title</span>
              <input value={title} onChange={(event) => updateAttributes({ title: event.target.value })} />
            </label>
            <label>
              <span>Description</span>
              <textarea
                rows={2}
                value={description}
                onChange={(event) => updateAttributes({ description: event.target.value })}
              />
            </label>
            <p className="editor-link-card-url">{url}</p>
          </div>
        </div>
        <div className="editor-row">
          {image && (
            <button type="button" onClick={() => updateAttributes({ image: null })}>
              Remove picture
            </button>
          )}
          <button type="button" className="editor-remove" onClick={deleteNode}>
            Remove card
          </button>
        </div>
      </div>
    </NodeViewWrapper>
  );
}
