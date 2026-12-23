import { expect, test } from "@playwright/test";
import { MARK, signIn, stamp } from "./helpers";

test("the reader pages load", async ({ page }) => {
  for (const path of ["/", "/software", "/about", "/projects", "/work-with-me", "/rss"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("the RSS link explains how to follow and copies the feed address", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.locator("footer").getByRole("link", { name: "RSS" }).click();
  await expect(page).toHaveURL(/\/rss$/);
  await expect(page.getByRole("heading", { level: 1, name: "Follow by RSS" })).toBeVisible();

  const everything = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Everything" }) });
  const address = everything.locator("code");
  await expect(address).toHaveText(/^https?:\/\/.+\/feed\.xml$/);
  await everything.getByRole("button", { name: "Copy the Everything feed address" }).click();
  await expect(everything.getByRole("button", { name: "Copy the Everything feed address" })).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await address.textContent());

  const feed = await page.request.get("/feed.xml");
  expect(feed.headers()["content-type"]).toContain("application/rss+xml");
});

test("unknown pages are real 404s", async ({ request }) => {
  for (const path of ["/nope", "/software/no-such-post", "/cooking/anything", "/nope/feed.xml"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test("a Work with me message reaches the inbox", async ({ page, context, baseURL }) => {
  const name = `${MARK} Visitor ${stamp()}`;
  await page.goto("/work-with-me");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Your email").fill("visitor@example.com");
  await page.getByLabel("What is it about?").selectOption("freelance");
  await page.getByLabel("Message").fill("I'd like a website for my band. Can we talk next week?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Thanks, your message is on its way.")).toBeVisible();

  await signIn(context, baseURL!);
  await page.goto("/admin/inbox");
  const message = page.getByRole("listitem").filter({ hasText: name });
  await expect(message).toBeVisible();
  await message.getByRole("button", { name: "Archive" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: name })).toHaveCount(0);
  await page.getByRole("link", { name: "Archived" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: name })).toBeVisible();
});

test("the contact form keeps what you typed when something is wrong", async ({ page }) => {
  await page.goto("/work-with-me");
  await page.getByLabel("Your name").fill(`${MARK} Short`);
  await page.getByLabel("Your email").fill("short@example.com");
  await page.getByLabel("What is it about?").selectOption("other");
  // Skip the browser's own minlength check to reach the server's.
  await page.getByLabel("Message").evaluate((element) => element.removeAttribute("minlength"));
  await page.getByLabel("Message").fill("Too short.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "at least 20 characters" })).toBeVisible();
  await expect(page.getByLabel("Message")).toHaveValue("Too short.");
  await expect(page.getByLabel("Your name")).toHaveValue(`${MARK} Short`);
});

test("a new topic gets its own page", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!);
  const slug = `e2e-${stamp()}`;
  await page.goto("/admin/topics");
  const form = page.locator("section", { has: page.getByRole("heading", { name: "New topic" }) });
  await form.getByLabel("Slug").fill(slug);
  await form.getByLabel("Name").fill(`${MARK} Topic`);
  await form.getByLabel("Description").fill("A topic made by the tests.");
  await form.getByRole("button", { name: "Add topic" }).click();
  await expect(form.getByText("Topic added.")).toBeVisible();

  const response = await page.goto(`/${slug}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(`${MARK} Topic`);

  // Reserved paths can't become topics.
  await page.goto("/admin/topics");
  await form.getByLabel("Slug").fill("about");
  await form.getByLabel("Name").fill(`${MARK} Clash`);
  await form.getByRole("button", { name: "Add topic" }).click();
  await expect(form.getByRole("alert").filter({ hasText: "already used by a page" })).toBeVisible();

  // An empty topic can be deleted, and its page goes with it.
  const panel = page.locator("section", { has: page.getByRole("heading", { name: `${MARK} Topic` }) });
  page.once("dialog", (dialog) => dialog.accept());
  await panel.getByRole("button", { name: "Delete topic" }).click();
  await expect(panel).toHaveCount(0);
  expect((await page.request.get(`/${slug}`)).status()).toBe(404);
});

test("editing the About page updates it for readers", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!);
  const words = `${MARK} About text ${stamp()}`;
  await page.goto("/admin/pages/about");
  await page.getByRole("textbox", { name: "About page" }).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type(words);
  await page.getByRole("button", { name: "Save page" }).click();
  await expect(page.getByText("Saved. The page is updated.")).toBeVisible();
  await page.goto("/about");
  await expect(page.getByText(words)).toBeVisible();

  // Empty it again, which brings back the placeholder text.
  await page.goto("/admin/pages/about");
  await page.getByRole("textbox", { name: "About page" }).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  await page.getByRole("button", { name: "Save page" }).click();
  await expect(page.getByText("Saved. The page is updated.")).toBeVisible();
  await page.goto("/about");
  await expect(page.getByText(words)).toHaveCount(0);
});
