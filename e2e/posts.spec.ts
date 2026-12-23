import { expect, test } from "@playwright/test";
import { cronSecret, deletePost, MARK, newPost, signIn, stamp, withDb, writePost } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await signIn(context, baseURL!);
});

test("signed-out visitors are sent to sign in", async ({ browser, baseURL }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${baseURL}/admin`);
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("link", { name: "Sign in with GitHub" })).toBeVisible();
  await context.close();
});

test("write, publish, rename, unpublish and delete a post", async ({ page }) => {
  const id = stamp();
  const title = `${MARK} Hello world ${id}`;
  const slug = `e2e-hello-world-${id}`;

  await newPost(page, "Software");
  await writePost(page, { title, body: "The first words of a test post.", excerpt: "A post written by the end-to-end tests." });
  await expect(page.getByText("Saved", { exact: false }).first()).toBeVisible({ timeout: 10_000 });

  await page.getByRole("button", { name: "Publish now" }).click();
  await expect(page.getByText("Published. It's live now.")).toBeVisible();

  // Readers see it straight away: on its own page, the home page and the feed.
  const response = await page.goto(`/software/${slug}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByText("The first words of a test post.")).toBeVisible();
  const ogImage = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(ogImage).toContain("opengraph-image");
  await page.goto("/");
  await expect(page.getByRole("link", { name: title })).toBeVisible();
  const feed = await page.request.get("/feed.xml");
  expect(await feed.text()).toContain(title);

  // Renaming a live post keeps the old link working.
  await page.goBack();
  await page.goto("/admin");
  await page.getByRole("link", { name: title }).click();
  await page.getByLabel("URL").fill(`${slug}-renamed`);
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page.getByText(/^Saved/)).toBeVisible();
  await page.goto(`/software/${slug}`);
  await expect(page).toHaveURL(new RegExp(`/software/${slug}-renamed$`));

  // Unpublishing takes it off the site.
  await page.goto("/admin");
  await page.getByRole("link", { name: title }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Unpublish" }).click();
  await expect(page.getByText("Unpublished. It's a draft again.")).toBeVisible();
  expect((await page.request.get(`/software/${slug}-renamed`)).status()).toBe(404);

  await deletePost(page, title);
  await expect(page.getByRole("link", { name: title })).toHaveCount(0);
});

test("a scheduled post goes live when the scheduler runs", async ({ page }) => {
  const id = stamp();
  const title = `${MARK} Scheduled ${id}`;
  await newPost(page, "Music");
  await writePost(page, { title, body: "Written now, published later.", excerpt: "A scheduled test post." });
  await page.getByRole("button", { name: "Schedule" }).click();
  await expect(page.getByText(/^Scheduled for/)).toBeVisible();
  expect((await page.request.get(`/music/e2e-scheduled-${id}`)).status()).toBe(404);

  // The scheduler refuses callers without the secret.
  expect((await page.request.post("/api/cron/publish")).status()).toBe(401);

  // Move the publish time into the past instead of waiting a day.
  await withDb((client) =>
    client.query("update posts set publish_at = now() - interval '1 minute' where title = $1", [title]),
  );
  const run = await page.request.post("/api/cron/publish", { headers: { Authorization: `Bearer ${cronSecret()}` } });
  expect(run.status()).toBe(200);
  expect((await run.json()).published).toContain(`/music/e2e-scheduled-${id}`);

  const live = await page.goto(`/music/e2e-scheduled-${id}`);
  expect(live?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  // Running it again publishes nothing new.
  const again = await page.request.post("/api/cron/publish", { headers: { Authorization: `Bearer ${cronSecret()}` } });
  expect((await again.json()).published).not.toContain(`/music/e2e-scheduled-${id}`);

  await deletePost(page, title);
  expect((await page.request.get(`/music/e2e-scheduled-${id}`)).status()).toBe(404);
});

test("previews show a draft only to the admin", async ({ page, browser, baseURL }) => {
  const title = `${MARK} Preview ${stamp()}`;
  const editorUrl = await newPost(page, "Art");
  await writePost(page, { title, body: "Not ready yet.", excerpt: "A draft." });
  await expect(page.getByText(/^Saved/)).toBeVisible({ timeout: 10_000 });

  await page.goto(`${editorUrl}/preview`);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByText("Preview of an unpublished post")).toBeVisible();

  const stranger = await browser.newContext();
  const strangerPage = await stranger.newPage();
  await strangerPage.goto(`${baseURL}${new URL(editorUrl).pathname}/preview`);
  await expect(strangerPage).toHaveURL(/\/admin\/login$/);
  await stranger.close();

  await deletePost(page, title);
});

// Generated pictures, so the test needs no files on disk.
async function picture(name: string, color: { r: number; g: number; b: number }) {
  const sharp = (await import("sharp")).default;
  const buffer = await sharp({ create: { width: 800, height: 600, channels: 3, background: color } }).png().toBuffer();
  return { name, mimeType: "image/png", buffer };
}

test("headings, images and galleries survive saving and publishing", async ({ page }) => {
  const id = stamp();
  const title = `${MARK} Blocks ${id}`;
  const editorUrl = await newPost(page, "Art");
  await page.getByPlaceholder("Title", { exact: true }).fill(title);
  await page.getByRole("textbox", { name: "Post body" }).click();
  await page.keyboard.type("## Section one");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Some words before the pictures.");
  await page.keyboard.press("Enter");

  let chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Image", exact: true }).click();
  await (await chooser).setFiles(await picture("blue.png", { r: 29, g: 78, b: 216 }));
  await expect(page.locator(".editor-block > img")).toHaveCount(1, { timeout: 30_000 });
  await page.getByPlaceholder("What the picture shows").fill("A blue square");

  // The image is still selected here: the gallery must go after it, not replace it.
  await page.getByRole("button", { name: "Gallery", exact: true }).click();
  chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Add images" }).click();
  await (await chooser).setFiles([await picture("red.png", { r: 190, g: 18, b: 60 }), await picture("green.png", { r: 4, g: 120, b: 87 })]);
  await expect(page.locator(".editor-gallery img")).toHaveCount(2, { timeout: 30_000 });

  await page.keyboard.press("ControlOrMeta+s");
  await expect(page.getByText(/^Saved/)).toBeVisible();

  // Everything comes back after a reload, with its settings.
  await page.goto(editorUrl);
  const body = page.getByRole("textbox", { name: "Post body" });
  await expect(body.getByRole("heading", { level: 2, name: "Section one" })).toBeVisible();
  await expect(page.locator(".editor-block > img")).toHaveCount(1);
  await expect(page.getByPlaceholder("What the picture shows")).toHaveValue("A blue square");
  await expect(page.locator(".editor-gallery img")).toHaveCount(2);

  await page.getByPlaceholder("One or two sentences for post lists").fill("A post with every kind of picture.");
  await page.getByRole("button", { name: "Publish now" }).click();
  await expect(page.getByText("Published. It's live now.")).toBeVisible();

  await page.goto(`/art/e2e-blocks-${id}`);
  await expect(page.getByRole("heading", { level: 2, name: "Section one" })).toBeVisible();
  await expect(page.getByRole("img", { name: "A blue square" })).toHaveCount(1);
  await expect(page.locator(".gallery-grid img")).toHaveCount(2);

  await deletePost(page, title);
});
