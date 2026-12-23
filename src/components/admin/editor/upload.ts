import { uploadImageAction } from "@/app/admin/_actions/media";
import type { ImageAttrs } from "@/lib/doc/types";

const MAX_EDGE = 2400;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

/**
 * Shrinks big photos in the browser before upload. Phone photos are often
 * 5–10 MB, over Vercel's 4.5 MB request limit, and slow on mobile data. The
 * server makes the final web-sized version. GIFs are sent as they are, so
 * animations survive.
 */
async function prepare(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 2_500_000) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? file), "image/webp", 0.9));
}

export async function uploadImage(file: File): Promise<ImageAttrs> {
  if (!ACCEPTED.includes(file.type)) throw new Error("Use a JPEG, PNG, WebP, AVIF or GIF image.");
  const blob = await prepare(file);
  const form = new FormData();
  form.set("file", new File([blob], file.name, { type: blob.type || file.type }));
  const result = await uploadImageAction(form);
  if (!result.ok) throw new Error(result.error);
  return result.image;
}

/** Opens the file picker and resolves with the chosen files (empty if cancelled). */
export function pickImages(multiple: boolean): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ACCEPTED.join(",");
    input.multiple = multiple;
    input.onchange = () => resolve(Array.from(input.files ?? []));
    input.oncancel = () => resolve([]);
    input.click();
  });
}
