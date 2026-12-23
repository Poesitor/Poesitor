# Poesitor

> **poesitor** (n.) a person who creates or arranges poetic or creative works with skill and artistry.

The personal blog of Abdulazeem Bakare: software, AI, business, hardware, music, art, animation and guitars. Posts are written in a custom admin and stored in Postgres.

## Stack

- Next.js 16 (App Router, Cache Components, server actions), React 19 with the React Compiler, TypeScript
- Postgres on Neon, through Drizzle ORM; migrations in `drizzle/`
- Tiptap for the editor; posts are stored as Tiptap JSON and rendered by an allow-list renderer (`src/components/content/Doc.tsx`)
- Tailwind CSS 4 with the typography plugin; Shiki for code
- Vercel for hosting and Vercel Blob for images
- OpenAI for the editor copilot and for screening Work with me messages; Resend for the email alert
- Vitest (rules, against PGlite) and Playwright (end to end)

## Run it locally

No Docker needed: `npm run db:local` runs a real Postgres from `node_modules`.

```bash
npm install
cp .env.example .env.local   # then fill in AUTH_SECRET and ADMIN_GITHUB_ID
npm run db:local             # terminal 1: Postgres on port 5433, data in .data/
npm run db:migrate           # creates the tables and the starting topics
npm run dev                  # terminal 2: http://localhost:3000
```

Open http://localhost:3000/admin and use **Sign in locally**, which only exists in development. Uploaded images go to `public/uploads/` when there's no Blob token.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | The site with hot reload |
| `npm run build` | Migrates the database, then builds for production |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm test` | Unit and database tests (Vitest with an in-memory Postgres) |
| `npm run test:e2e` | End-to-end tests in a browser, against a production build (run `npm run build` first) |
| `npm run db:local` | A local Postgres for development |
| `npm run db:migrate` | Applies migrations and seeds an empty database |
| `npm run db:generate` | Writes a new migration after a change to `src/db/schema.ts` |

On Windows in Git Bash, run Vitest from a path with a capital drive letter (`cd C:/...`). With `/c/...`, Vitest loads itself twice and reports "failed to find the runner".

## How it fits together

- **Reader pages** (`src/app/(site)/`) read through cached functions in `src/lib/content.ts`. Every read is cached until the admin changes something, so readers never wait on the database.
- **The admin** (`src/app/admin/`) is behind GitHub sign-in. `src/proxy.ts` redirects anyone without a session, and every page and server action checks the session again.
- **Post rules** (`src/lib/admin/posts.ts`): slugs are unique per topic, renaming a live post leaves a redirect, and scheduled publishing is idempotent. They're tested in `posts.test.ts`.
- **Scheduled posts** are published by `.github/workflows/publish-scheduled.yml`, which calls `/api/cron/publish` every 15 minutes.
- **Work with me** messages are validated, rate-limited per visitor in Postgres, stored, then screened by OpenAI after the response is sent. If screening fails, the message is kept and marked "not screened".

## Docs

- [docs/setup.md](docs/setup.md): the accounts and settings needed to go live
- [docs/writing.md](docs/writing.md): how to write in the admin
- [docs/plans/poesitor-blog.md](docs/plans/poesitor-blog.md): the plan and the decisions behind it

## Shipping

Changes go through pull requests. CI (`.github/workflows/ci.yml`) runs lint, types, unit tests, a build and the end-to-end tests against a throwaway Postgres. Merging to `main` deploys to production on Vercel, and the build migrates the production database first. Preview deployments skip migrations.
