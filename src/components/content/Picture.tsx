import type { ImageAttrs } from "@/lib/doc/types";

/**
 * A plain <img>: uploads are already resized and compressed when they're
 * uploaded, so they skip Vercel's image optimisation (and its free-tier quota).
 * Width and height stop the page jumping while it loads; the blur placeholder
 * shows until the image arrives.
 */
export default function Picture({ image, sizes, className }: { image: ImageAttrs; sizes?: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.src}
      alt={image.alt}
      width={image.width ?? undefined}
      height={image.height ?? undefined}
      sizes={sizes}
      loading="lazy"
      decoding="async"
      className={className}
      style={
        image.blurDataUrl
          ? { backgroundImage: `url(${image.blurDataUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
          : undefined
      }
    />
  );
}
