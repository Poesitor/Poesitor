import type { BrowserContext, Page } from "@playwright/test";
import { SignJWT } from "jose";
import pg from "pg";

/** Everything the tests create carries this marker, so teardown can find and remove it. */
export const MARK = "E2E";

export function stamp(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set for the end-to-end tests (see .env.example).`);
  return value;
}

/** Signs in the way a real admin session works: a token signed with AUTH_SECRET. */
export async function signIn(context: BrowserContext, baseURL: string): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  const token = await new SignJWT({ login: "e2e" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(requireEnv("ADMIN_GITHUB_ID"))
    .setIssuedAt(now)
    .setExpirationTime(now + 60 * 60)
    .sign(new TextEncoder().encode(requireEnv("AUTH_SECRET")));
  await context.addCookies([{ name: "poesitor_session", value: token, url: baseURL, httpOnly: true, sameSite: "Lax" }]);
}

export async function withDb<T>(run: (client: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client({ connectionString: requireEnv("DATABASE_URL") });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

/** Starts a new post in a topic and returns the editor's URL. */
export async function newPost(page: Page, topicName: string): Promise<string> {
  await page.goto("/admin");
  await page.getByLabel("New post in").selectOption({ label: topicName });
  await page.getByRole("button", { name: "Write a post" }).click();
  await page.waitForURL(/\/admin\/posts\/\d+$/);
  return page.url();
}

/** Types a title, body and excerpt into the open editor. */
export async function writePost(page: Page, { title, body, excerpt }: { title: string; body: string; excerpt: string }) {
  await page.getByPlaceholder("Title", { exact: true }).fill(title);
  const editor = page.getByRole("textbox", { name: "Post body" });
  await editor.click();
  await page.keyboard.type(body);
  await page.getByPlaceholder("One or two sentences for post lists").fill(excerpt);
}

/** Deletes a post through the admin, so the site's caches are refreshed too. */
export async function deletePost(page: Page, title: string): Promise<void> {
  page.once("dialog", (dialog) => dialog.accept());
  await page.goto("/admin");
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("button", { name: "Delete post" }).click();
  await page.waitForURL(/\/admin$/);
}

export function cronSecret(): string {
  return requireEnv("CRON_SECRET");
}
