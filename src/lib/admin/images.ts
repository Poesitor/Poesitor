import "server-only";
import sharp from "sharp";
import { getDb } from "@/db";
import { media } from "@/db/schema";
import { slugify } from "@/lib/doc/text";
import type { ImageAttrs } from "@/lib/doc/types";
import { storeFile } from "@/lib/storage";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel's request limit is 4.5 MB.
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
const MAX_WIDTH = 1600;

/**
 * Resizes an image for the web, makes a tiny blurred placeholder, stores it and
 * records it in the media table. SVGs are refused: they can carry scripts.
 * Animated GIFs are kept as they are so they still move.
 */
export async function processAndStoreImage(input: Buffer, contentType: string, name: string): Promise<ImageAttrs> {
  if (!ACCEPTED_IMAGE_TYPES.includes(contentType)) {
    throw new Error("Use a JPEG, PNG, WebP, AVIF or GIF image.");
  }
  if (input.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("That image is over 4 MB. Export a smaller version and try again.");
  }

  const source = sharp(input, { animated: contentType === "image/gif" });
  const metadata = await source.metadata();
  const isAnimatedGif = contentType === "image/gif" && (metadata.pages ?? 1) > 1;

  let output: Buffer;
  let outputType: string;
  let width: number;
  let height: number;
  if (isAnimatedGif) {
    output = input;
    outputType = "image/gif";
    width = metadata.width ?? 0;
    height = metadata.pageHeight ?? metadata.height ?? 0;
  } else {
    const { data, info } = await sharp(input)
      .rotate()
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    output = data;
    outputType = "image/webp";
    width = info.width;
    height = info.height;
  }

  const blur = await sharp(input).rotate().resize(16, 16, { fit: "inside" }).webp({ quality: 40 }).toBuffer();
  const blurDataUrl = `data:image/webp;base64,${blur.toString("base64")}`;

  const base = slugify(name.replace(/\.[a-z0-9]+$/i, "")) || "image";
  const extension = outputType === "image/gif" ? "gif" : "webp";
  const stored = await storeFile(`images/${base}.${extension}`, output, outputType);

  await getDb().insert(media).values({
    url: stored.url,
    storageKey: stored.key,
    contentType: outputType,
    sizeBytes: output.byteLength,
    width,
    height,
    blurDataUrl,
  });

  return { src: stored.url, alt: "", width, height, blurDataUrl };
}
