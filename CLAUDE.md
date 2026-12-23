# Poesitor

A personal blog with many topics, by Abdulazeem Bakare. Plan: `docs/plans/poesitor-blog.md`. Its `## Decisions (2026-12-22 review)` and `## As built` sections are current and override the older decisions above them. The site is one Next.js app on Vercel, with posts written in a custom admin at `/admin` and stored in Neon Postgres through Drizzle.

## How we work
- Coaching is off (since 2026-12-22). Claude builds the site; Abdulazeem writes the posts, and does hands-on learning in other projects.
- Code ships through pull requests that Abdulazeem merges. Merging to `main` deploys to production, and the build migrates the production database first. Preview deploys skip migrations.
- Before opening a PR, run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`, and run `npm run test:e2e` after the build when admin or reader flows change. CI runs all of these.
- Local database: `npm run db:local` (embedded Postgres on port 5433, no Docker), then `npm run db:migrate`. Settings go in `.env.local` (see `.env.example`); never commit it.
- Schema changes: edit `src/db/schema.ts`, then run `npm run db:generate`. Migrations only move forward: add, backfill, then remove in a later release.
- Post, topic and contact rules live in `src/lib/` as plain functions taking a `Db`, tested with Vitest against PGlite. Server actions in `src/app/admin/_actions/` call `requireAdmin()` first, every time.
- Reader pages read through the cached functions in `src/lib/content.ts` (`"use cache"` with tags). Anything that changes what readers see must call `updateTag` (in actions) or `revalidateTag` (in route handlers) for the right tag.
- `cacheComponents` is on and `partialPrefetching` is off (see the comment in `next.config.ts`). Read the Next 16 docs in `node_modules/next/dist/docs/` before changing how pages load data.
- On Windows in Git Bash, run Vitest from `C:/...` (capital drive letter); `/c/...` makes it fail with "failed to find the runner".
- Docs: `docs/setup.md` (accounts and settings for going live), `docs/writing.md` (the admin, for the author).
- `docs/coaching.md`, `docs/curriculum.md` and `.coach/` date from the coaching period and are kept only for reference.
