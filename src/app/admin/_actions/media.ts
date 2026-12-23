"use server";

import { processAndStoreImage } from "@/lib/admin/images";
import { fetchLinkCard } from "@/lib/admin/link-preview";
import { requireAdmin } from "@/lib/auth";
import type { ImageAttrs, LinkCardAttrs } from "@/lib/doc/types";

export type UploadResult = { ok: true; image: ImageAttrs } | { ok: false; error: string };
export type LinkCardResult = { ok: true; card: LinkCardAttrs } | { ok: false; error: string };

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export async function uploadImageAction(formData: FormData): Promise<UploadResult> {
  await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose an image first." };
  try {
    const image = await processAndStoreImage(Buffer.from(await file.arrayBuffer()), file.type, file.name);
    return { ok: true, image };
  } catch (error) {
    console.error("Image upload failed", error);
    return { ok: false, error: message(error) };
  }
}

export async function fetchLinkCardAction(url: string): Promise<LinkCardResult> {
  await requireAdmin();
  try {
    return { ok: true, card: await fetchLinkCard(url, processAndStoreImage) };
  } catch (error) {
    return { ok: false, error: `Couldn't read that link: ${message(error)}` };
  }
}
