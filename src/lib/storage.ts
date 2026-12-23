import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

// Where uploaded files go. Production uses Vercel Blob; locally, with no token
// set, files land in public/uploads (git-ignored) and are served by Next.js.
// Keep every storage call behind this function so the provider can change.

export type StoredFile = { url: string; key: string };

export async function storeFile(key: string, body: Buffer, contentType: string): Promise<StoredFile> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const blob = await put(key, body, {
      access: "public",
      contentType,
      addRandomSuffix: true,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return { url: blob.url, key: blob.pathname };
  }

  if (process.env.VERCEL) {
    throw new Error("Uploads need Vercel Blob: create a Blob store and connect it to the project (BLOB_READ_WRITE_TOKEN).");
  }

  const extension = path.extname(key);
  const unique = `${key.slice(0, key.length - extension.length)}-${randomBytes(4).toString("hex")}${extension}`;
  const filePath = path.join(process.cwd(), "public", "uploads", unique);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, body);
  return { url: `/uploads/${unique}`, key: unique };
}
