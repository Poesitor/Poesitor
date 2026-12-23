"use client";

import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { useState } from "react";
import type { ImageAttrs } from "@/lib/doc/types";
import { pickImages, uploadImage } from "./upload";

export default function GalleryView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const images = (node.attrs.images ?? []) as ImageAttrs[];
  const [status, setStatus] = useState<string | null>(null);

  const setImages = (next: ImageAttrs[]) => updateAttributes({ images: next });

  const add = async () => {
    const files = await pickImages(true);
    if (files.length === 0) return;
    const added: ImageAttrs[] = [];
    for (const [index, file] of files.entries()) {
      setStatus(`Uploading ${index + 1} of ${files.length}…`);
      try {
        added.push(await uploadImage(file));
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "Upload failed.");
        if (added.length) setImages([...images, ...added]);
        return;
      }
    }
    setImages([...images, ...added]);
    setStatus(null);
  };

  const move = (index: number, step: number) => {
    const next = [...images];
    const target = index + step;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setImages(next);
  };

  return (
    <NodeViewWrapper className={`editor-block ${selected ? "is-selected" : ""}`} data-drag-handle>
      <div contentEditable={false} className="editor-block-fields">
        <p className="editor-block-label">Gallery · {images.length} image{images.length === 1 ? "" : "s"}</p>
        {images.length > 0 && (
          <ul className="editor-gallery">
            {images.map((image, index) => (
              <li key={`${image.src}-${index}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.src} alt={image.alt} />
                <input
                  value={image.alt}
                  onChange={(event) =>
                    setImages(images.map((item, i) => (i === index ? { ...item, alt: event.target.value } : item)))
                  }
                  placeholder="Alt text"
                  aria-label={`Alt text for image ${index + 1}`}
                />
                <span className="editor-gallery-actions">
                  <button type="button" onClick={() => move(index, -1)} aria-label="Move left" disabled={index === 0}>
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    aria-label="Move right"
                    disabled={index === images.length - 1}
                  >
                    →
                  </button>
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((_, i) => i !== index))}
                    aria-label={`Remove image ${index + 1}`}
                  >
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="editor-row">
          <button type="button" onClick={add}>
            Add images
          </button>
          <button type="button" className="editor-remove" onClick={deleteNode}>
            Remove gallery
          </button>
          {status && (
            <span role="status" className="editor-status">
              {status}
            </span>
          )}
        </div>
      </div>
    </NodeViewWrapper>
  );
}
