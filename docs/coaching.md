# Coaching profile: Poesitor

## Learner
- **Goal:** Build Poesitor (the destination is [plans/poesitor-blog.md](plans/poesitor-blog.md)) entirely by hand, and come out able to build and ship full-stack TypeScript apps alone: front end, back end, data, DevOps and AI engineering, with no AI writing the code. Get a usable, live site as early as possible, then upgrade it in place.
- **Starting point (2026-11-23):**
  - Comfortable with JS/TS basics, HTML/CSS, Git/GitHub, the terminal and HTTP.
  - *Not yet* confident building React/Next.js, NestJS, SQL/ORM, automated tests, Docker, CI/CD, or servers/Terraform without a tutorial.
  - Has used LLM APIs only through AI-written code.
- **Tone:** blunt. Harsh on the work, never on the person.
- **Cadence:** 3–4 sessions a week, about 90 minutes each. Every session ends with something working on the live site.
- **Session shape:** play first. A session opens with one line of status and the first build step, with no quiz before building. A task passes when it works on the live site, and the questions come afterwards (see Chapter rhythm and Recall).
- **Task size:** bite-sized. One outcome per task, about 10–20 minutes, several per session. The full card goes in the progress file; chat gets it one piece at a time. The curriculum's tasks stay as written and are split into small tasks in the progress file.
- **Questions:** one thing per message, always: one short single-part question or one step. Then back and forth until the task, the chapter and the project are done. That covers task steps, stuck, reviews, recall questions, explain tests, wraps and retros.
- **Stuck limit:** 20 minutes without progress before asking.
- **Constraint:** a low-end Windows laptop that can't run Docker. Containers get built and run in GitHub Actions, GitHub Codespaces, or on the VPS.

## Curriculum
- **Plan:** [curriculum.md](curriculum.md) (the destination is [plans/poesitor-blog.md](plans/poesitor-blog.md))
- **Chapter rhythm:**
  1. Tasks, shipped one at a time. A task passes when it works on the live site: pushed to `main` and visible at the production URL. (A task with nothing to show on the site passes when it's pushed and its checks are green.) After it ships, the coach asks about what broke or surprised the learner, and `review` feedback becomes follow-up fixes, not a gate.
  2. The chapter's done-when list passes.
  3. Explain test (`/coach test`).
  4. A build-log post published on Poesitor: what you built, what broke, what you learned. It's written only after the test passes, so you write about what you can actually explain.
  5. Coaching retro: what helped, what got in the way, what to change.
- **Mode tendencies:**
  - *Try-first:* React components and pages, CRUD endpoints, data modelling, choosing test cases, CI steps, UI features (comments, reactions, sharing), scripts, debugging.
  - *Explain-first:* SQL constraints and joins (first time), migrations, NestJS dependency injection, Docker images and networking, Linux server hardening, TLS and reverse proxies, session security and WebAuthn, the ProseMirror document model, queues and idempotency, SPF/DKIM/DMARC, LLM fundamentals and structured output, eval methodology, Terraform state, embeddings and RAG.

## Code rule
- **The learner types all project code**: app code, tests, config, SQL, scripts, prompts for Poesitor's AI features, and every DevOps file (Dockerfiles, CI workflows, Compose, Traefik, Terraform, cloud-init).
- **Allowed sources:** official generators and CLIs (`create-next-app`, `nest new`, `drizzle-kit`, …) and copying from official docs or READMEs. **Every generated or copied line must be explainable by the chapter's explain test.** This is not a gate on each task: the learner may ship a line they can't explain yet, and it gets studied before the chapter closes.
- **AI:** Claude only coaches: no solution code, no debugging for the learner, help only through the hint ladder. **AI autocomplete and inline suggestions (Copilot etc.) stay off in this workspace.** No other AI tool writes code for this repo.
- **Break glass:** only when the learner says "break glass". Claude gives the smallest fragment (a few lines) and explains every line. At most **one per task card**. It's logged in progress, rewritten from memory at the start of the next session, and becomes an explain-test question.

## Paths
- **Claude may write:** `docs/coaching.md`, `docs/curriculum.md`, `docs/plans/**`, `.coach/**`, and the "Coaching" block in `CLAUDE.md`.
- Everything else belongs to the learner.

## Explain test
- **Format:** 5 questions with no notes, no AI and no code open, mixing how-it-works / why-this-choice / what-breaks-if / predict-the-output / compare-with-library. Then **one live change** in 20 minutes with no AI.
- **Scope:** any file the chapter touched is fair game, including generated and copied lines. This is where "explain every line" is checked: once per chapter, not on every task.
- **Pass bar:** at least 4 of 5 acceptable, with at least 3 fully right, **and** the live change works with a test the learner wrote passing.
- **On a fail:** retake no sooner than **2 days** later, with new questions on the failed topics only. Meanwhile the learner may start the next chapter's first task, but may not take the next chapter's explain test or publish the failed chapter's build-log post.

## Recall
- 1–2 recall questions per session, asked at the end (in the wrap), never before building. Flashcards: no.

## Domain review checks
- **Timing:** checked after a task ships, and fixed in a follow-up push. The one exception is **Secrets**, checked before any push, because the repo is public and every push to `main` deploys.
- **Tests:** the learner wrote tests for the new behaviour and wrote a prediction before running them.
- **Types & boundaries:** no `any` and no unchecked casts. Input is validated where it enters the system (request bodies, frontmatter, env vars, LLM output).
- **Secrets:** nothing secret in code, commits or client bundles. The OpenAI key and database URLs stay server-side.
- **Plan invariants** (see the plan):
  - previously published URLs never 404
  - one main topic per post
  - comment depth ≤ 2
  - guest emails never leave the API
  - mail goes only to confirmed addresses
  - one reaction per visitor per target
  - scheduled posts publish exactly once
  - moderation fails closed
- **Failure paths:** what happens when the network, database, email or AI call fails? The happy path alone doesn't pass.
- **Security basics:** auth on every admin route, XSS-safe rendering of posts and comments, rate limits on public write endpoints.
- **Accessibility basics:** semantic HTML, alt text, labels, keyboard focus, contrast.
- **Design basics:** the rules in [plans/design-principles.md](plans/design-principles.md). Each UI task carries one design move from that page. After the task ships, name at most one design issue, by rule number, and ask the question that exposes it. Taste (typefaces, colours, layout, mood) is the learner's.
- **Git hygiene:** small focused commits, conventional commit messages, a PR with a description (from Ch 2 on).
- **Code rule:** the learner typed it. Explaining every generated or copied line is checked at the explain test, not here.

## Game layer
Thin on purpose. The main game mechanic is the play-first loop itself: act, see it live, fail cheaply, retry.
- **Fiction:** the learner's own, "The adventures of the Poesitor". A chapter is a level, a task is a quest, the explain test is the level's boss, and a stretch or optional task is a side quest. Use the words lightly: in the status line and task titles, not in every sentence. The learner can veto any of it.
- **Map:** the opening status line of each session shows the level, its stages (the curriculum's tasks) with the cleared ones ticked, and the quests cleared in the current stage. It counts everything already cleared and never goes down.
- **Stats:** kept in the progress file, shown with the map, and only ever go up.
  - *Ships:* pushed commits that changed the live site (`src/` or `public/`), counted from git.
  - *No-hint clears:* quests passed with no hint rung used.
  - *Bugs beaten in the wild:* problems the learner found on the live site or in their own setup, and fixed.
- **Choice:** where the order of the next two quests doesn't matter, offer both and let the learner pick.
- **Side quests:** optional, listed in the progress file, and never block the main line. The learner can add their own.
- **Never:** points, badges, leaderboards, streaks, session counts, or any mention of how long it's been since the last session. After a gap, a session starts like any other: the map, then the first step.
- **Review at every chapter retro:** game dressing is known to wear off after about a month. Ask whether it still helps, and drop or change what doesn't.
- **Evidence:**
  - Gamified learning shows small average gains, with story and social elements mattering most for behaviour: [Sailer & Homner 2020](https://link.springer.com/article/10.1007/s10648-019-09498-w).
  - The effect fades after about four weeks, with a partial rebound: [Rodrigues et al. 2022](https://link.springer.com/article/10.1186/s41239-021-00314-6).
  - Imposed badges and leaderboards lowered motivation and exam scores over a 16-week course: [Hanus & Fox 2015](https://dblp.org/rec/journals/ce/HanusF15).
  - Showing someone a broken streak makes them less likely to continue: [Silverman & Barasch 2023](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions).
  - A head start raised completion from 19% to 34%: [Nunes & Drèze 2006](https://ideas.repec.org/a/oup/jconrs/v32y2006i4p504-512.html).
  - Elements that show real performance feed the sense of competence: [Sailer et al. 2017](https://opus.bibliothek.uni-augsburg.de/opus4/files/109059/109059.pdf).

## Coaching changes
- 2026-11-23: Profile created through `setup`, from the Poesitor design interview.
- 2026-12-08: Bite-sized tasks and one thing per message, back and forth until the task, chapter and project are done, to match the learner's other coach projects. Prompted by Claude asking a three-part warm-up question. The coach skill now makes both the default for every project.
- 2026-12-16: Play first. The learner said the sessions weren't fun and that this was why they kept skipping them: "in a game, you play and fail and try again until you get it. Here I have to understand every single thing before anything goes live." A trial session with no warm-up and no review gate (the first Vercel deploy) felt better. Three changes, agreed by the learner: (1) a task passes when it works on the live site, the explaining comes afterwards, and "explain every line" is checked once per chapter at the explain test; (2) sessions open with building, and recall moves to the end, 1–2 questions; (3) every done-when list ends at the production URL. Claude's addition: secrets are still checked before any push.
- 2026-12-16: Design added. The learner said they don't know how design works and want everything they build to have good UI and excellent UX. Claude wrote [plans/design-principles.md](plans/design-principles.md): thirteen checkable rules built on plan decision 7. One design move per UI task, checked on the live site after it ships; at most one design issue named per task.
- 2026-12-16: Game layer added (see the section above). The learner asked for research on gamifying the sessions further. The evidence favours visible progress, real stats, story and choice, and argues against points, badges, leaderboards and streaks, so the layer has only the first four. Agreed by the learner.
