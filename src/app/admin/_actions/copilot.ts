"use server";

import { z } from "zod";
import { AiUnavailableError } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { type CopilotSuggestion, suggest } from "@/lib/copilot";
import { plainText } from "@/lib/doc/text";
import type { DocNode } from "@/lib/doc/types";

export type CopilotResult = { ok: true; suggestion: CopilotSuggestion } | { ok: false; error: string };

const requestSchema = z.object({
  kind: z.enum(["titles", "excerpt", "tags", "social"]),
  title: z.string().max(200),
  excerpt: z.string().max(300),
  topic: z.string().max(80),
  tags: z.array(z.string().max(40)).max(12),
  content: z.custom<DocNode>((value) => typeof value === "object" && value !== null),
  url: z.string().max(300),
});

export async function copilotAction(request: unknown): Promise<CopilotResult> {
  await requireAdmin();
  const parsed = requestSchema.safeParse(request);
  if (!parsed.success) return { ok: false, error: "That request didn't make sense." };
  const { kind, content, ...rest } = parsed.data;
  try {
    const suggestion = await suggest(kind, { ...rest, body: plainText(content) });
    return { ok: true, suggestion };
  } catch (error) {
    if (error instanceof AiUnavailableError) return { ok: false, error: error.message };
    console.error("Copilot failed", error);
    return { ok: false, error: error instanceof Error ? error.message : "The copilot couldn't answer. Try again." };
  }
}
