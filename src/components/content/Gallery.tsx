"use client";

import { useEffect, useRef, useState } from "react";
import type { ImageAttrs } from "@/lib/doc/types";

/** A grid of images. Clicking one opens it full screen, with arrow keys to move between them. */
export default function Gallery({ images }: { images: ImageAttrs[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open !== null && !dialog.open) dialog.showModal();
    if (open === null && dialog.open) dialog.close();
  }, [open]);

  const move = (step: number) =>
    setOpen((current) => (current === null ? null : (current + step + images.length) % images.length));

  const current = open === null ? null : images[open];

  return (
    <div className="gallery not-prose">
      <ul className="gallery-grid" data-count={Math.min(images.length, 4)}>
        {images.map((image, index) => (
          <li key={`${image.src}-${index}`}>
            <button type="button" onClick={() => setOpen(index)} aria-label={`Open image ${index + 1} of ${images.length}${image.alt ? `: ${image.alt}` : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.src}
                alt={image.alt}
                width={image.width ?? undefined}
                height={image.height ?? undefined}
                loading="lazy"
                decoding="async"
                style={image.blurDataUrl ? { backgroundImage: `url(${image.blurDataUrl})`, backgroundSize: "cover" } : undefined}
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="gallery-dialog"
        aria-label="Image viewer"
        onClose={() => setOpen(null)}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") move(1);
          if (event.key === "ArrowLeft") move(-1);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(null);
        }}
      >
        {current && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current.src} alt={current.alt} width={current.width ?? undefined} height={current.height ?? undefined} />
            {current.alt && <figcaption>{current.alt}</figcaption>}
          </figure>
        )}
        <div className="gallery-controls">
          {images.length > 1 && (
            <>
              <button type="button" onClick={() => move(-1)} aria-label="Previous image">
                ←
              </button>
              <span aria-live="polite">
                {(open ?? 0) + 1} / {images.length}
              </span>
              <button type="button" onClick={() => move(1)} aria-label="Next image">
                →
              </button>
            </>
          )}
          <button type="button" onClick={() => setOpen(null)} aria-label="Close">
            ✕
          </button>
        </div>
      </dialog>
    </div>
  );
}
