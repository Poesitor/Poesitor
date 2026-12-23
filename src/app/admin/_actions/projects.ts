"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { done, failed, type FormState } from "@/lib/admin/form-state";
import { processAndStoreImage } from "@/lib/admin/images";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/content";

const optionalUrl = z
  .string()
  .trim()
  .transform((value) => value || null)
  .pipe(z.url({ protocol: /^https?$/, error: "Links must start with https:// or http://." }).nullable());

const projectSchema = z.object({
  title: z.string().trim().min(1, "Give the project a title.").max(100),
  description: z.string().trim().min(1, "Say what the project is.").max(500),
  url: optionalUrl,
  repoUrl: optionalUrl,
  position: z.coerce.number().int("Order must be a whole number."),
});

async function imageFrom(formData: FormData) {
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return undefined;
  const image = await processAndStoreImage(Buffer.from(await file.arrayBuffer()), file.type, file.name);
  return { imageUrl: image.src, imageWidth: image.width, imageHeight: image.height };
}

function parse(formData: FormData) {
  return projectSchema.safeParse({
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    url: formData.get("url") ?? "",
    repoUrl: formData.get("repoUrl") ?? "",
    position: formData.get("position") || 0,
  });
}

const firstIssue = (error: z.ZodError) => error.issues[0]?.message ?? "Check the form and try again.";

export async function saveProjectAction(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return failed(firstIssue(parsed.error));
  const id = Number(formData.get("id") || 0);

  let image;
  try {
    image = await imageFrom(formData);
  } catch (error) {
    return failed(error instanceof Error ? error.message : "Couldn't use that image.");
  }
  const removeImage = formData.get("removeImage") === "on";
  const imageFields = image ?? (removeImage ? { imageUrl: null, imageWidth: null, imageHeight: null } : {});

  const db = getDb();
  if (id) {
    const updated = await db
      .update(projects)
      .set({ ...parsed.data, ...imageFields })
      .where(eq(projects.id, id))
      .returning({ id: projects.id });
    if (updated.length === 0) return failed("That project doesn't exist any more.");
  } else {
    await db.insert(projects).values({ ...parsed.data, ...imageFields });
  }
  updateTag(TAGS.projects);
  return done(id ? "Saved." : "Project added.");
}

export async function deleteProjectAction(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  await getDb().delete(projects).where(eq(projects.id, Number(formData.get("id"))));
  updateTag(TAGS.projects);
  return done("Deleted.");
}
