# Poesitor — Blog Plan

> Status: design settled through a planning interview on 2026-11-23, reviewed on 2026-12-22, and built the same day on the branch `feat/final-version` (see `## As built` at the end). Merged in PR #1 and live on poesitor.com since 2026-12-23.
> Author: Abdulazeem Bakare · Brand: **Poesitor**
>
> **2026-12-22: coaching is off.** Claude builds Poesitor, and Abdulazeem writes the posts and learns in other projects. The decisions below were re-checked in a grilling session; the results are in `## Decisions (2026-12-22 review)`, which overrides anything earlier, and `## As built` records where the build differs. The old coached route, [../curriculum.md](../curriculum.md), is kept only for reference.

## What & why

Poesitor is a personal, multi-topic blog written by one author: Abdulazeem Bakare. It covers software, AI and tech, business, hardware, music, art, animation and guitars. Its purpose is **personal branding that brings in opportunities**: developers, founders and CEOs read the posts relevant to them and come to Abdulazeem with jobs, collaborations and other openings.

The codebase is **itself a portfolio piece**. It's a public GitHub repo meant to show off full-stack, DevOps and AI engineering. "Flamboyant" means impressive *engineering*, not flashy visuals.

> **poesitor** (n.) — a person or entity that creates or arranges poetic or creative works with skill and artistry. From Latin *poesis* ("poetry, creation"; Greek *poiesis*, "making") + *-sitor* (agent, as in *compositor*). Used as the site's tagline and About-page hook.

## Decisions

### Product & audience
1. **One author** (Abdulazeem). Readers can't publish posts.
2. **Many topics, different audiences.** Software/AI/tech, business, hardware, music, art, animation, guitars, with more added later.
3. **Every post has a permanent, shareable link** meant for topic-specific social accounts.
4. **Success = inbound opportunities**, not just traffic.
5. **Pages:** Home, topic sections, posts, **About**, **Work with me** (contact form stating what Abdulazeem is open to), **Projects/portfolio**, and a **newsletter you subscribe to by topic**. No CV page.
6. **Brand:** "Poesitor" is the site name and domain, and its definition is the tagline. The full name *Abdulazeem Bakare* appears on every byline, in every page title ("Post · Poesitor by Abdulazeem Bakare"), on the About page, and in the JSON-LD `Person` metadata. Optionally, a full-name domain redirects to the site. *Why:* the coined word ties all the topics together and matches the X handle, while the name keeps the site findable when someone searches for him.
7. **Design:** clean, editorial and typography-led, with an accent colour per topic, light/dark mode and subtle motion. The visuals serve the writing.

### Architecture & stack
8. **Built from scratch, with a full custom admin from day one** (rejected: Substack/Hashnode/Medium, Ghost/WordPress). *Why:* the repo is the showcase.
9. **TypeScript monorepo:** pnpm workspaces + Turborepo, containing `apps/web` (reader site, Next.js), `apps/admin` (Next.js), `apps/api` (NestJS), and shared `packages/*` (db, ui, editor, types/validation).
10. **Next.js front ends + a separate NestJS API.** *Why NestJS over bare Express:* NestJS runs on Express but adds modules, dependency injection, guards, validation, scheduling and Swagger, and gives a structure reviewers recognise.
11. **Database:** Neon Postgres with the **Drizzle** ORM.
12. **Media:** **Neon Object Storage** (S3-compatible, branches along with the database), accessed through a `StorageService` interface so it can be swapped for Backblaze B2 or AWS S3. Uploads are processed in the API: resized into AVIF/WebP variants, given blur placeholders, and given audio waveforms. **Videos are YouTube embeds.**
13. **Editor:** **Tiptap**, with a custom headless UI. Posts are stored as Tiptap JSON and rendered to React on the server. Custom block types cover audio, gallery, YouTube, code and so on.
14. **Scheduling and background jobs:** Redis + BullMQ in NestJS.
15. **Email:** Resend + React Email, used for the newsletter, reply notifications, contact alerts and email confirmation.

### Content model
16. **Topic sections + tags.** Each post has exactly **one main topic**, plus free-form tags. Topics are managed in the admin, each with its own landing page, description, accent colour and RSS feed.
17. **URLs: `/{topic}/{slug}` with automatic 301 redirects.** Every slug or topic change records the old path.

### Comments
18. **Guest comments** (name + email, no account). *Trade-off accepted:* more spam, offset by AI moderation and a review queue.
19. **Threaded replies limited to 2 levels.** The author's own comments carry an "Author" badge so guests can't pass themselves off as him.
20. **Opt-in email notifications for replies.** The first use of an email address requires a confirmation click, and every email has one-click unsubscribe.
21. **Reactions** on posts and comments: a small fixed set, one per visitor per item (tracked by an anonymous cookie), with per-IP rate limits.

### AI (provider: OpenAI, using the existing API key)
22. Released in waves:
    - **Wave 1 (launch):** AI **moderation** of comments and contact-form messages. Clean messages publish automatically; borderline ones go to a review queue with a reason.
    - **Wave 2:** **Editor copilot**: rewrite/tighten text, suggest titles, SEO descriptions and tags, and draft social posts for each platform and topic account.
    - **Wave 3 (after ~10–15 posts):** **"Ask my blog"** (retrieval-augmented answers with citations, streamed) + **semantic search** + **related posts**, using OpenAI embeddings in pgvector.
23. All AI calls go through a single NestJS `AiModule`. The API key stays on the server only. Public AI endpoints get **rate limits per visitor and a monthly spend cap**.

### Admin auth
24. **Passkey-only sign-in (WebAuthn), no password.** At least two passkeys are registered (laptop via Windows Hello PIN, and phone). Sign-in from other devices works by QR code. Recovery uses offline backup codes, with an **SSH-only recovery command** on the VPS as the last resort. The admin runs on its own subdomain (e.g. `admin.poesitor.dev`).

### Sharing & growth
25. **AI-drafted social copy plus one-click share buttons** (X / LinkedIn share links, copy buttons). Links carry **UTM tags** so analytics shows which platform each reader came from. Until wave 2 arrives, it's share buttons and copy-link only.
26. **SEO:** an automatically generated preview image per post in its topic colour, a sitemap, RSS per topic, canonical URLs and JSON-LD.
27. **Newsletter:** double opt-in, topic preferences, one email per new post (batched if several are published the same day), and one-click unsubscribe.

### Hosting & DevOps
28. **No Cloudflare** (the user's call).
29. **Next.js apps on Vercel.** **NestJS, Redis, background workers and Umami run on a VPS** (≈4–8 GB RAM, ≈€8–15/mo) using Docker Compose behind **Traefik**. The VPS must be in the **same region as Neon**.
30. **No Docker on the laptop** (it's low-end). Local development runs apps directly with `pnpm dev` against a Neon dev branch. **GitHub Actions builds all container images** and pushes them to GHCR.
31. **Full per-PR environments:** each PR gets a Vercel preview, its own API container (`pr-N.api.poesitor.dev`), and its own Neon branch with copied data and files. Everything is torn down on merge or close, with a nightly sweep for leftovers.
32. **Infrastructure as code:** Terraform for the VPS, DNS, Neon and Vercel; cloud-init for the server's first boot.
33. **Releases:** images are tagged with the git commit, so rollback means redeploying the previous commit's image. Migrations only move forward (expand → migrate → contract).
34. **Observability:** Sentry (web, admin, API), structured logs, an **external** uptime monitor, and self-hosted Umami analytics.

### Quality bar (verification)
35. **Full test pyramid with CI gates and AI evals:**
    - Unit tests for domain logic (slug/redirects, scheduling, reaction limits, comment depth).
    - Integration tests for the API against a throwaway Neon branch.
    - **Playwright** end-to-end tests for critical flows: write → schedule → publish a post; comment → moderation → notification; subscribe → confirm → receive; passkey login.
    - Automated **WCAG 2.2 AA** checks (axe) inside the Playwright tests.
    - A **moderation eval**: a labelled set of comments scored in CI, which fails if accuracy regresses.
    - Required checks before merge: type-check, lint, format, all test layers, and the moderation eval.
36. **Repo hygiene:** MIT licence for the code (post content lives in the database, not the repo), secret scanning, conventional commits, PRs even when working solo, and ADRs for the major decisions.
37. **English only. No fixed deadline.** Ship in waves.

## Data model sketch

| Entity | Key fields | Notes |
|---|---|---|
| `Topic` | slug, name, description, accentColor, order | Managed in the admin |
| `Post` | topicId, slug, title, excerpt, contentJson (Tiptap), status (`draft`/`scheduled`/`published`/`archived`), publishAt, publishedAt, coverMediaId, seo fields | One main topic |
| `Tag`, `PostTag` | name/slug | Many-to-many |
| `Redirect` | fromPath → postId | Written on every slug or topic change |
| `Media` | storageKey, kind (image/audio), variants, blurhash, waveform, alt, status | Videos are YouTube blocks, not media rows |
| `Project` | slug, title, description, media, links | Linked to related posts |
| `Comment` | postId, parentId, authorName, authorEmail (private), isAuthor, status (`pending`/`approved`/`rejected`/`spam`), moderation {verdict, reason, model} | Max depth 2 |
| `ReplySubscription` | email, commentId, confirmedAt, unsubscribeToken | |
| `Reaction` | targetType (post/comment), targetId, kind, visitorId | |
| `Subscriber` | email, topicIds, confirmedAt, unsubscribeToken | Newsletter |
| `ContactMessage` | name, email, kind (job/freelance/collab/other), body, moderation, status | Admin inbox |
| `AdminPasskey`, `BackupCode` | credential data; hashed codes + usedAt | |
| `PostChunk` *(wave 3)* | postId, text, embedding (pgvector) | For search, related posts and the assistant |

**Invariants (rules that must always hold)**
- A URL that was ever published returns either the post (200) or a 301 to its current URL, never a 404. A redirect may never shadow a live path.
- A post has exactly one main topic, and `(topic, slug)` is unique.
- A comment's parent must be a top-level comment (depth ≤ 2).
- Guest emails never appear in public pages or public API responses.
- Notification and newsletter emails go only to **confirmed** addresses, and bounced or complaining addresses are suppressed.
- Each visitor has at most one reaction per target.
- A scheduled post publishes **exactly once** (the job is idempotent).
- **Moderation fails closed:** if the AI call errors or times out, the comment goes to `pending`, never to `approved`.

## Edge cases & failure modes
- **OpenAI outage:** comments queue as pending and a retry job runs; the admin shows the backlog.
- **Spend cap reached:** public AI features degrade gracefully (the assistant is hidden or shows a notice; moderation falls back to manual review).
- **Neon cold start** (the free tier pauses when idle): reader pages are cached as static pages (ISR) on Vercel, so readers rarely reach the API directly.
- **Media processing failure:** the upload is marked failed and the editor offers a retry.
- **Scheduled publish failure:** BullMQ retries with backoff and reports to Sentry.
- **Leftover PR environment:** a teardown runs on PR close, plus a nightly sweep.
- **Admin lockout:** backup codes, then the SSH recovery command.
- **Impersonation in comments:** only the authenticated author gets the "Author" badge.

## Release waves
- **Wave 1 — Launch:** the reader site (home, topics, posts, About, Work with me, Projects, newsletter sign-up); the admin (Tiptap editor + custom blocks, media pipeline, drafts/scheduling, topics/tags, moderation queue, inbox, subscribers); comments with threads, reactions and reply emails; AI moderation; newsletter sending; share buttons + UTM; SEO/preview images/RSS; analytics and monitoring; CI/CD, per-PR environments and Terraform.
- **Wave 2:** editor copilot (including social drafts).
- **Wave 3:** embeddings, semantic search, related posts and "Ask my blog".

**Suggested first milestone:** a *walking skeleton*. Scaffold the monorepo, set up CI, Terraform the VPS, and deploy a hello-world web + admin + API end to end, including one per-PR preview. This proves the DevOps setup works before any features are built.

## Estimated running cost
Vercel free tier · VPS ≈ €8–15/mo · Neon free tier to start · domain ≈ $10–15/yr · Resend free tier · Sentry free tier · Umami self-hosted · OpenAI usage (pennies at launch, capped). **About $10–20/month in total.**

## Open questions (deliberately deferred)
- **Domain & handles:** check whether `poesitor.com` / `.dev` / `.io` and matching social handles are available. Optionally get a full-name domain to redirect.
- **VPS provider & region:** must be next to Neon. Neon Object Storage may be limited to certain regions (one source said `us-east-2` for new projects), so verify at setup.
- **Neon Object Storage maturity:** sources disagree on beta vs GA. Verify it before relying on it; the `StorageService` interface is the fallback.
- **OpenAI models per feature, the embedding model and its vector dimension:** choose at build time from OpenAI's lineup and pricing then.
- **Monthly AI spend cap amount** and per-visitor rate limits.
- **Initial topic list, accent colours, and the reaction set.**
- **The list of custom editor blocks for v1** (e.g. code, image, gallery, audio, YouTube, callout, link embed).
- **Weekly time budget.** There's no deadline. Draft 3–5 posts while building so the site launches with content.

## Decisions (2026-12-22 review)

> Settled in a grilling session on 2026-12-22, after coaching ended and before Claude builds the full version. **Where this section disagrees with anything above, this section wins.**

### Direction
1. **Writing first.** The posts bring in the opportunities, and the code serves readers and the author. The repo is no longer meant as a showcase of hand-built DevOps. *Replaces the "why" of 8, and 9, 10, 14 and 29–32.*
2. **One Next.js app on managed services:** Vercel, plus Neon Postgres with Drizzle. No NestJS API, VPS, Docker, Traefik, Terraform, Redis/BullMQ or monorepo. Vercel preview deployments stay.
3. **Budget: free tiers plus the domain** (about $10–15 a year), with OpenAI usage on top and capped. Upgrade a service only when a limit actually bites.
4. **Domain: poesitor.com.** Its availability hasn't been checked and it hasn't been bought. Point the apex A record at `76.76.21.21`, the Vercel address that loads on the author's mobile network (the default Vercel address does not).

### Authoring
5. **A custom admin, with posts in the database.** Chosen over Markdown in git (Claude's recommendation) for writing from the phone, scheduling and rich blocks. Tiptap editor, with posts stored as Tiptap JSON (13 stands).
6. **The admin lives at `/admin` in the same app.** *Replaces the subdomain in 24.*
7. **Sign in with GitHub**, allowing only the author's account, matched on GitHub's numeric user ID (it survives a username change). GitHub handles recovery. *Replaces 24: no passkeys, backup codes or SSH recovery.* Every admin page, route handler and server action checks the session on the server; a proxy or middleware is never the only guard.
8. **Blocks at launch:** headings, lists, links, quotes, code (highlighted with Shiki), single images, YouTube, **image gallery** and **link preview cards**. No audio and no callouts. *Replaces the audio and waveform parts of 12.*
9. **Link cards are captured once, when pasted.** The admin fetches the title, description and image (refusing private and internal addresses), copies the image into storage, and the card stays editable. Readers never trigger a fetch.
10. **Media on Vercel Blob** (free tier; check its limits before building), served through `next/image`. *Replaces Neon Object Storage in 12.*
11. **Scheduled publishing:** a GitHub Actions workflow calls a protected publish endpoint every 15 minutes (Vercel Hobby cron runs only once a day). Publishing is idempotent and revalidates the affected pages. *Replaces 14.*

### Features
12. **No comments or reactions at launch.** 18–21 and their entities are kept for later.
13. **No newsletter at launch.** RSS only (site-wide and per topic, already built). Resend sends only the Work with me alert to the author. *Defers 27 and most of 15.*
14. **AI: wave 1 moderation, for the Work with me form only, plus the wave 2 copilot.** The copilot suggests titles, the excerpt, tags and a social post for each platform. **It never rewrites the author's prose.** Wave 3 waits until there are 10–15 published posts. Every OpenAI call is server-side in one module, and moderation fails closed (`pending`).
15. **No analytics.** That drops the UTM tags on share links. Share buttons (X, LinkedIn, copy link) stay. *Replaces Umami in 34 and the UTM part of 25.*
16. **Pages:** Home, topics, posts, About, Work with me, and Projects (5 stands). Work with me is a form whose messages are moderated, then land in an admin inbox and trigger an email alert. About and the Work with me intro are editable in the admin, and projects are managed there.

### Process
17. **Code reaches production through PRs the author merges.** Claude builds each phase on a branch, CI runs, and Vercel gives a preview backed by its own Neon branch. The author checks the preview and merges.
18. **Quality bar (35, trimmed):**
    - Unit tests: slugs, redirects, scheduling, the import.
    - Integration tests against a Neon branch.
    - Playwright end-to-end tests: write → schedule → publish; the admin refusing signed-out and wrong users; contact form → moderation.
    - axe accessibility checks, and a small moderation eval.
    - Required on every PR: lint, type-check and tests.
19. **Markdown v0 → database cutover.** The Markdown v0 goes live now, so writing starts at once. At cutover, an import script moves the Markdown posts into the database under the same `/topic/slug` URLs, and the Markdown loader is deleted. The cutover ships only once the admin can write and publish.

### Decided by Claude (veto any)
- Neon connected through Vercel's integration, so each preview gets its own database branch.
- Topics move into the database, seeded from `content/topics.json`.
- Rate limits stored in Postgres (no Redis).
- Auth library chosen at build time.
- An OpenAI spend cap of $5/month, set as a project budget, plus a per-IP rate limit on the contact form.
- Sentry free tier for errors.
- An external uptime monitor is optional.

### Open questions
- Is poesitor.com available? If not, choose again before email is set up.
- Free-tier limits to verify when each piece is built: Vercel Blob, Resend, and Neon branches per preview.
- OpenAI models for moderation and the copilot: chosen at build time.
- The author's content: the About text, what Work with me says the author is open to, and the projects list.
- Comments, the newsletter, audio and wave 3: revisit after 10–15 posts.

### The author's steps (accounts and money)
Buy poesitor.com and add it to Vercel, create the Neon database (Vercel marketplace), create a GitHub OAuth app, set up a Resend account with its DNS records, add an OpenAI key with a budget, create a Vercel Blob store, and optionally a Sentry account. Claude gives exact steps when a phase needs them.

### Build order
0. **Now:** push the Markdown v0 so writing starts.
1. **Core:** switch to the domain; Neon and the Drizzle schema (topics, posts, tags, redirects, pages, projects, contact messages); the admin with GitHub sign-in; the Tiptap editor with the basic blocks; drafts, preview, publish, redirects on rename and scheduling; import the Markdown posts and cut over; CI.
2. **Media:** images on Vercel Blob, the gallery, link cards.
3. **Pages:** About, Work with me (moderation, inbox, email alert), Projects.
4. **Copilot.**
5. **Sharing and monitoring:** per-post preview images in the topic colour, share buttons, Sentry.

## As built (2026-12-22)

> Where the build differs from the decisions above. **This section wins.**

- **19, the Markdown v0, never shipped.** The author chose to finish the full version first, so there is no import or cutover. Build order step 0 was dropped, along with the import's unit test in 18.
- **Previews share the production database (replaces 17 and the first "Decided by Claude" item).** `npm run build` runs migrations only on production deploys and skips them on preview deploys, so an unmerged pull request can never change the production schema. A preview of a change that needs a new migration may error until it's merged. CI tests every pull request against its own throwaway Postgres instead.
- **Images are plain `<img>` tags (replaces "served through `next/image`" in 10).** Uploads are resized (1600 px), compressed to WebP and given a blur placeholder when they're uploaded, so they skip Vercel's image optimisation and its free-tier quota.
- **No auth library.** GitHub OAuth is two short route handlers (`src/app/api/auth/github/`), and the session is a signed cookie (jose, HS256). `src/proxy.ts` redirects signed-out visitors, and every page and action checks the session again (7 stands).
- **Moderation's "fails closed" state is called `unchecked` (14).** The message is kept, shown in the inbox as "not screened", and still triggers the email alert. Spam and abuse are kept, but don't trigger an email.
- **Topics are seeded from `src/db/seed-topics.json`** into an empty database.
- **Tests (18):** rules for posts, topics, rate limits and contact screening run in Vitest against PGlite, an in-memory Postgres, with the real migrations. Playwright covers write → publish → rename → unpublish, schedule → cron → live, previews, sign-in refusal, the contact form → inbox, topics and pages. CI runs lint, types, Vitest, a build and Playwright on every pull request. **Not built yet:** axe accessibility checks and the moderation eval.
- **Deferred:** Sentry and an uptime monitor. Add them once the site is live and has readers.
- **Local development needs no Docker:** `npm run db:local` runs Postgres from the `embedded-postgres` package.
- **Domain and DNS (2026-12-23; replaces the A record in 4, and 28).** poesitor.com is registered, with its DNS on Cloudflare (DNS only, no proxy). Vercel didn't accept the `76.76.21.21` A record there, so both the apex and `www` use Vercel's per-project CNAME. `poesitor.com` is the main domain and `www` redirects to it. If the site stops loading on the author's mobile network, check these records first (see `docs/setup.md`, step 1).
- **The GitHub OAuth app allows several redirect URIs.** GitHub's form now accepts up to 10, so the "one callback address" limit no longer applies. Only `https://poesitor.com/api/auth/github/callback` is registered.

