# Going live: accounts and settings

The code is ready. What's left is a handful of accounts and settings that only you can set up, because they're tied to your name, your card or your inbox. Do them in this order. All of them are free except the domain.

Every setting below goes into **Vercel → your project → Settings → Environment Variables**, for the **Production** environment, unless a step says otherwise. Settings take effect on the next deploy: after you add them, open **Deployments**, click the three dots on the latest one and choose **Redeploy**.

## The settings at a glance

| Variable | Needed for | Where it comes from |
|---|---|---|
| `DATABASE_URL` | everything | Neon, added for you by Vercel (step 2) |
| `AUTH_SECRET` | signing in | you generate it (step 3) |
| `ADMIN_GITHUB_ID` | signing in | your GitHub account number (step 3) |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | signing in | a GitHub OAuth app (step 4) |
| `BLOB_READ_WRITE_TOKEN` | image uploads | Vercel Blob, added for you (step 5) |
| `CRON_SECRET` | scheduled posts | you generate it (step 6) |
| `OPENAI_API_KEY` | the copilot and spam screening | OpenAI (step 7) |
| `RESEND_API_KEY`, `CONTACT_FROM`, `CONTACT_TO` | the Work with me email alert | Resend (step 8) |

The site runs without the last two. Without OpenAI, the copilot says it isn't set up, and Work with me messages arrive marked "not screened". Without Resend, messages still land in the admin inbox; you just don't get an email.

To generate a random secret, run this in a terminal:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

## 1. The domain

1. Check that **poesitor.com** is free and buy it from any registrar (Cloudflare, Porkbun and Namecheap are all fine).
2. In Vercel, open **Settings → Domains** and add `poesitor.com` and `www.poesitor.com`.
3. Make `poesitor.com` the main domain. Vercel may set it up the other way round, so check: edit `www.poesitor.com` to **redirect to `poesitor.com`**, and edit `poesitor.com` to serve Production with no redirect. This matters for two things:
   - **Canonical links.** Vercel builds them from the shortest domain, so a site served on `www` would point search engines at a redirect.
   - **Sign-in.** The site sends GitHub the address you're on, so it has to match the redirect address in step 4.
4. At your registrar, add the DNS records Vercel shows for each domain. If your DNS is on Cloudflare, set each record to **DNS only** (grey cloud). The orange cloud gets in the way of Vercel's certificate.
5. Wait until Vercel shows both domains as valid. It can take from a few minutes to a few hours.

Vercel then uses poesitor.com for canonical links, the sitemap and the RSS feeds automatically.

Your mobile network blocks some of Vercel's addresses, and which ones changes over time. `76.76.21.21` is the only address that has worked in every test, but Vercel didn't accept it as the main record when the domain was set up in December 2026, so the domain uses the records Vercel suggested. If poesitor.com stops loading on mobile data but works elsewhere, check these records first.

## 2. The database

1. In Vercel, open **Storage → Create Database → Neon** (Postgres) and choose the free plan.
2. Connect it to the Poesitor project for **Production and Preview**. Vercel adds `DATABASE_URL` for you.
3. If Neon offers a separate database branch for each preview deployment, leave that off. Previews share the production database and never change its structure: migrations run only on production deploys.
4. If Neon offers its own sign-in (Neon Auth, or "managed Better Auth"), leave that off too. The site has its own GitHub sign-in (steps 3 and 4).

The first production deploy after this creates the tables and the eight starting topics.

## 3. Who is allowed in

1. `ADMIN_GITHUB_ID` is your GitHub account's number (not your username). Open `https://api.github.com/users/<your-username>` and copy the `id` value. For the account the GitHub CLI is signed in as on your laptop, it's `125555284`.
2. `AUTH_SECRET` is a random secret of at least 32 characters (use the command above). It signs your session. Changing it signs you out everywhere.

## 4. Sign in with GitHub

1. Open **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Fill in:
   - Application name: `Poesitor admin`
   - Homepage URL: `https://poesitor.com`
   - Application description: leave it empty
   - Redirect URI: `https://poesitor.com/api/auth/github/callback`
   - Leave **Allow wildcard matching**, **Enable Device Flow** and **Expire user access tokens** off. The site uses GitHub's token once, to read your account number, and then discards it.
3. Click **Register application** and copy the **Client ID** into `GITHUB_CLIENT_ID`. Then click **Generate a new client secret** and copy it into `GITHUB_CLIENT_SECRET`. GitHub shows the secret only once.

Signing in works only on the addresses listed under **Redirect URIs** (up to 10). To sign in somewhere else, such as your `*.vercel.app` address, add `https://<that address>/api/auth/github/callback` as another redirect URI. Preview deployments get a new address each time, so sign in on poesitor.com instead.

## 5. Image uploads

In Vercel, open **Storage → Create → Blob**, create a store and connect it to the project. Vercel adds `BLOB_READ_WRITE_TOKEN`. Images are resized and compressed before they're stored, so the free allowance goes a long way.

## 6. Scheduled posts

Scheduled posts are published by a GitHub Action that runs every 15 minutes (`.github/workflows/publish-scheduled.yml`).

1. Generate a random `CRON_SECRET` and add it to Vercel.
2. In GitHub, open the repository's **Settings → Secrets and variables → Actions**:
   - On the **Secrets** tab, add `CRON_SECRET` with the same value.
   - On the **Variables** tab, add `SITE_URL` with the value `https://poesitor.com` (no slash at the end).
3. To check it, open **Actions → Publish scheduled posts → Run workflow**. A green run means it's working.

GitHub can run scheduled jobs a few minutes late when it's busy, so a post scheduled for 9:00 can go live at about 9:05. The Action also stops running if the repository has no activity for 60 days; GitHub emails you first, and one click turns it back on.

## 7. OpenAI

1. On platform.openai.com, create a project called Poesitor and an API key for it. Put the key in `OPENAI_API_KEY`.
2. In the project's **Limits**, set a monthly budget of **$5**. Poesitor uses a small model, and the only public route to it (the Work with me form) is rate-limited, so normal use costs cents.
3. Optional: `OPENAI_MODEL` picks the model. The default is `gpt-5-mini`.

## 8. Email alerts for Work with me

1. On resend.com, add the domain `poesitor.com` and add the DNS records Resend shows you at your registrar. Wait until Resend marks the domain verified.
2. Create an API key with sending access and put it in `RESEND_API_KEY`.
3. Set `CONTACT_FROM` to `Poesitor <hello@poesitor.com>` and `CONTACT_TO` to the inbox you read.

Replying to an alert email replies to the person who wrote, because the alert sets their address as Reply-To.

## 9. Check it

After the redeploy:

1. Open `https://poesitor.com/admin` and sign in with GitHub.
2. Write a short test post, publish it, and open it on your phone.
3. Send yourself a message through Work with me and check that it reaches the inbox and your email.
4. Delete the test post and the message.

Then start writing: [writing.md](writing.md) explains the editor.
