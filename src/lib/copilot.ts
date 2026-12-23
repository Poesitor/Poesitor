import "server-only";
import { z } from "zod";
import { generateStructured } from "./ai";

// The editor copilot. It suggests the parts around a post (titles, the
// excerpt, tags, social posts) and never rewrites the post itself.

export type CopilotKind = "titles" | "excerpt" | "tags" | "social";

export type CopilotDraft = {
  title: string;
  excerpt: string;
  topic: string;
  tags: string[];
  body: string;
  url: string;
};

export type CopilotSuggestion =
  | { kind: "titles"; options: string[] }
  | { kind: "excerpt"; options: string[] }
  | { kind: "tags"; options: string[] }
  | { kind: "social"; x: string; linkedin: string };

const MAX_BODY_CHARACTERS = 24_000;

const BASE = `You help Abdulazeem Bakare publish posts on Poesitor, a personal blog about software, AI, business, hardware, music, art, animation and guitars.
Rules:
- Use only what the post says. Never add facts, numbers, claims or opinions that aren't in it.
- Match the post's own voice and tone. Plain, specific English. No hype words ("game-changer", "unlock", "dive in", "delve"), no clickbait, no emojis.
- You suggest; the author decides. Never rewrite or summarise the whole post.`;

function describe(draft: CopilotDraft): string {
  const body = draft.body.length > MAX_BODY_CHARACTERS ? `${draft.body.slice(0, MAX_BODY_CHARACTERS)}\n[…]` : draft.body;
  return [
    `Topic: ${draft.topic}`,
    `Current title: ${draft.title || "(none yet)"}`,
    `Current excerpt: ${draft.excerpt || "(none yet)"}`,
    `Current tags: ${draft.tags.join(", ") || "(none yet)"}`,
    "",
    "Post:",
    body || "(empty)",
  ].join("\n");
}

const optionsSchema = z.object({ options: z.array(z.string()) });
const socialSchema = z.object({ x: z.string(), linkedin: z.string() });

export async function suggest(kind: CopilotKind, draft: CopilotDraft): Promise<CopilotSuggestion> {
  if (!draft.body.trim()) throw new Error("Write some of the post first: suggestions come from what it says.");
  const input = describe(draft);

  switch (kind) {
    case "titles": {
      const { options } = await generateStructured(
        optionsSchema,
        "titles",
        `${BASE}\nSuggest 5 titles for this post, each under 70 characters. Make them specific to what the post actually covers. Vary the angle: a plain statement, a question, a claim the post supports.`,
        input,
      );
      return { kind, options: options.map((option) => option.trim()).filter(Boolean).slice(0, 5) };
    }
    case "excerpt": {
      const { options } = await generateStructured(
        optionsSchema,
        "excerpts",
        `${BASE}\nSuggest 3 excerpts. An excerpt is one or two sentences, 120 to 160 characters, shown under the title in post lists, in search results and in link previews. It should make the right reader want to read on by saying what they'll get, without giving the whole point away.`,
        input,
      );
      return { kind, options: options.map((option) => option.trim()).filter(Boolean).slice(0, 3) };
    }
    case "tags": {
      const { options } = await generateStructured(
        optionsSchema,
        "tags",
        `${BASE}\nSuggest 3 to 6 tags: short, lowercase, one or two words each, naming the specific subjects of the post (not the topic itself, which is already "${draft.topic}"). Prefer tags already in use if they fit.`,
        input,
      );
      const tags = options.map((tag) => tag.trim().toLowerCase().replace(/^#/, "")).filter(Boolean);
      return { kind, options: [...new Set(tags)].slice(0, 6) };
    }
    case "social": {
      const draftPosts = await generateStructured(
        socialSchema,
        "social_posts",
        `${BASE}\nWrite two posts that share this blog post. The link is added after your text, so don't include a URL.
- x: for X, at most 240 characters. One concrete, interesting point from the post, in the author's first person. At most one hashtag, only if it's natural.
- linkedin: for LinkedIn, 3 to 6 short lines. Open with the most useful idea from the post, say who it's for, end with an invitation to read. No hashtags walls (at most three, at the end).`,
        input,
      );
      return {
        kind,
        x: `${draftPosts.x.trim()}\n\n${draft.url}`,
        linkedin: `${draftPosts.linkedin.trim()}\n\n${draft.url}`,
      };
    }
  }
}
