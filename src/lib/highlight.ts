import { cacheLife } from "next/cache";
import { bundledLanguages, codeToHtml } from "shiki";

/**
 * Code to highlighted HTML, with light and dark colours (globals.css switches
 * between them). Cached by the code and language, so each block is
 * highlighted once. Shiki escapes the code, so the output is safe to inject.
 */
export async function highlight(code: string, language: string): Promise<string> {
  "use cache";
  cacheLife("max");
  const lang = language in bundledLanguages ? language : "text";
  return codeToHtml(code, {
    lang,
    themes: { light: "github-light", dark: "github-dark" },
  });
}
