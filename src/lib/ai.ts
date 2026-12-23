import "server-only";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";

// The one place Poesitor talks to OpenAI. The key stays on the server. Spend is
// capped by the project budget in the OpenAI dashboard; the only public path
// that reaches here (the Work with me form) is rate-limited per visitor.

export class AiUnavailableError extends Error {
  constructor() {
    super("AI isn't set up yet: add OPENAI_API_KEY to the environment.");
  }
}

let cached: OpenAI | null = null;

function client(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new AiUnavailableError();
  cached ??= new OpenAI({ apiKey, timeout: 25_000, maxRetries: 1 });
  return cached;
}

export function aiModel(): string {
  return process.env.OPENAI_MODEL || "gpt-5-mini";
}

/** Asks the model for JSON matching `schema`, and returns it parsed and validated. */
export async function generateStructured<T extends z.ZodType>(
  schema: T,
  name: string,
  instructions: string,
  input: string,
): Promise<z.infer<T>> {
  const response = await client().responses.parse({
    model: aiModel(),
    instructions,
    input,
    text: { format: zodTextFormat(schema, name) },
  });
  if (!response.output_parsed) throw new Error("The model didn't return a usable answer.");
  return response.output_parsed as z.infer<T>;
}

/** OpenAI's free moderation check for abusive content. */
export async function isFlaggedByModeration(text: string): Promise<{ flagged: boolean; categories: string[] }> {
  const result = await client().moderations.create({ model: "omni-moderation-latest", input: text });
  const first = result.results[0];
  const categories = Object.entries(first?.categories ?? {})
    .filter(([, value]) => value === true)
    .map(([key]) => key);
  return { flagged: Boolean(first?.flagged), categories };
}
