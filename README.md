# Ithaka

**Before you email a founder, open Ithaka.**

Ithaka is a cold-email assistant for people looking for work at startups. You upload your resume. Ithaka ranks startups by how close their work is to what you've built, finds the founder's real email address, and writes a first draft from facts on your resume and their website. You edit it, then send it from your own Gmail with one confirmed click, or copy it and send it yourself. Nothing goes out without your confirmation.

Everything runs on your own machine with open-source models. No paid APIs or API keys are needed.

## A look around

<p align="center">
  <img src="docs/screenshots/landing-hero.webp" alt="Ithaka landing page: a dusk island scene with the headline 'Ithaka finds the startups you fit, and the founder to email' and a live activity feed" width="100%">
</p>

The landing page is built like a small film. The hero is an illustrated island at dusk with a slow parallax as you scroll, and the activity feed on the right plays out a real run: a match, a verified address, a ready draft. A Pause button stops it, and everything holds still for people who turn on reduced motion.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/landing-how.webp" alt="How it works: three cards that animate a ranked match list, an email check crossing out wrong guesses, and a draft typing itself"></td>
    <td width="50%"><img src="docs/screenshots/landing-compare.webp" alt="A side-by-side of a typical cold email and an Ithaka draft, with each personal detail highlighted and labelled"></td>
  </tr>
  <tr>
    <td><b>How it works.</b> Each card is a live preview: matches rank in, wrong email guesses get crossed out, and a draft types itself. Each has a Replay button.</td>
    <td><b>Template vs. Ithaka.</b> A toggle compares a generic cold email with an Ithaka draft and labels where every personal detail came from.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/landing-cta.webp" alt="Call-to-action banner with a daytime island scene and the line 'Before you email a founder, open Ithaka.'"></td>
    <td width="50%"><img src="docs/screenshots/landing-footer.webp" alt="Night-time footer with a dithered Ithaka wordmark, a crescent moon and a lighthouse beam"></td>
  </tr>
  <tr>
    <td><b>Three scenes, one island.</b> Dusk in the hero, day in the call to action, night in the footer.</td>
    <td><b>The footer.</b> The wordmark is drawn dot by dot with an ordered dither, lit by a lighthouse.</td>
  </tr>
</table>

### Inside the app

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/app-startups.webp" alt="Startups page with a left sidebar and a two-column grid of startup cards showing domain, description, tags and founder count"></td>
    <td width="50%"><img src="docs/screenshots/app-startup-detail.webp" alt="Trigger.dev detail page with links, a description, research tags, matching tags grouped by market and technology, and the founders"></td>
  </tr>
  <tr>
    <td><b>Startups.</b> Every startup in the database, paginated. The sidebar collapses to icons and remembers your choice.</td>
    <td><b>A startup up close.</b> What it does, the tags from its website, the tags Ithaka matches on, and who founded it.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/app-calendar.webp" alt="Calendar page inviting you to connect Google Calendar with read-only access"></td>
    <td width="50%"><img src="docs/screenshots/login.webp" alt="Sign-in card with Continue with Google and an email and password form"></td>
  </tr>
  <tr>
    <td><b>Calendar.</b> Connect Google Calendar read-only to see your week. Meetings with founders Ithaka knows about get a badge linking to their startup.</td>
    <td><b>Sign in.</b> Google, or email and password.</td>
  </tr>
</table>

### On a phone

<table>
  <tr>
    <td width="33%"><img src="docs/screenshots/mobile-onboarding.webp" alt="Phone view of onboarding asking for a resume upload"></td>
    <td width="33%"><img src="docs/screenshots/mobile-startups.webp" alt="Phone view of the startups list in a single column"></td>
    <td width="33%"><img src="docs/screenshots/mobile-menu.webp" alt="Phone view with the navigation drawer open from the left"></td>
  </tr>
  <tr>
    <td><b>Onboarding.</b> Upload a resume and review what Ithaka read before it's saved.</td>
    <td><b>One column.</b> Pages reflow down to 320px wide, with no sideways scrolling.</td>
    <td><b>The menu.</b> The sidebar becomes a drawer that slides in from the left.</td>
  </tr>
</table>

### Details that hold it together

- **One set of components.** Buttons, inputs, cards, badges and alerts are built on Radix UI with shared variants, so every page looks and behaves the same.
- **Loading states everywhere.** Each page has a skeleton while it loads, and buttons show a spinner while their action runs.
- **Motion with purpose.** Animations explain the product or confirm an action, run on transform and opacity only, and respect reduced-motion settings.
- **Accessible by default.** Visible focus rings, labelled icon buttons, keyboard-reachable menus, and status that never relies on colour alone.

## How it works

### 1. Reading your resume

- The PDF is split into sections (experience, projects, skills, education) by matching its headings.
- A local LLM (Qwen 3.5 4B via Ollama) pulls out your profile, roles and projects.
- You review and correct everything before it's saved. Nothing is stored until you confirm.

### 2. Matching you to startups

Profiles and startups are indexed in the background:

- Each startup's website is researched, then its description and tags are stored.
- Your projects, roles and each startup are split into chunks and embedded with `nomic-embed-text` into Postgres (pgvector).
- Your profile is ranked against every startup twice:
  - **Semantic:** cosine similarity between your chunks and theirs.
  - **Keyword:** BM25 over shared topics, so rare topics count more than common ones.
- The two rankings are combined with **Reciprocal Rank Fusion** (k = 60). A fit label (strong, good or weak) comes from the raw similarity.
- The LLM writes a two-sentence reason for each match, naming the project of yours it's closest to. Reasons are cached and only regenerated when your profile or the startup changes.

### 3. Finding the founder's email

Ithaka tries two sources, in order:

1. **GitHub commits.** If the startup has a GitHub repo, Ithaka finds the founder's account (by name, or by a username that looks like their name, plus a link to the startup). It reads their email from public commits, skipping GitHub `noreply` addresses.
2. **Pattern guesses.** For a founder named Maya Chen, Ithaka tries these, in this order:
   - `maya`, `maya.chen`, `mayachen`, `mchen`, `m.chen`
   - `chen`, `maya_chen`, `mayac`, `chen.maya`

   It tries them on the startup's website domain. With no website, or for an AI startup, it also tries guessed domains such as `name.com`, `getname.com`, `name.ai` and `nameai.com`. A domain is only used if its DNS says it receives mail.

Every candidate is checked with [Reacher](https://github.com/reacherhq/check-if-email-exists), which asks the mail server whether the mailbox exists without sending an email. Checks are rate-limited (one every 12 seconds by default). On catch-all domains, which accept mail for any address, a guess is saved as "unknown" rather than "verified".

### 4. Drafting the email

- Pick a founder and a goal: a specific role, an open application, and so on. You can add a note.
- Ithaka writes a draft from proven cold-email structures, using only facts from your profile and the startup's website.
- You can edit and save it, copy it, or regenerate it with a note on what to change.
- Any `[placeholder]` left in the draft is flagged, and blocks sending until you fill it in.

### 5. Sending it

- Connect Gmail once from any draft. Ithaka asks Google only for permission to send, not to read your mail.
- Press **Send email**. A confirmation shows who it's from, who it's to, the subject and the full text. Nothing goes out until you press **Send now**.
- It is sent from your own Gmail, so it appears in your Sent folder and replies come straight to you.
- A sent draft is locked and marked **Sent**, and it can never be sent twice. Ithaka only sends to a founder address that passed verification.

## Tech stack

| Area         | Tools                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| App          | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui                                                                 |
| Auth         | Auth.js (NextAuth v5): Google and email/password, JWT sessions. Google Calendar (read-only) and Gmail (send-only) through their REST APIs |
| Data         | Postgres 17 with pgvector (Docker), Drizzle ORM, zod                                                                                      |
| Jobs         | pg-boss queues run by two Node workers                                                                                                    |
| AI           | Ollama: `qwen3.5:4b-q4_K_M` for text, `nomic-embed-text` for embeddings                                                                   |
| Email checks | Reacher (`reacherhq/backend`), DNS MX lookups, GitHub REST API                                                                            |

## Setup

### Prerequisites

- Node.js 20 or newer
- Docker Desktop
- [Ollama](https://ollama.com)
- A Google OAuth client, if you want Google sign-in. Email and password sign-in works without it.

### 1. Install and configure

```powershell
npm install
Copy-Item .env.example .env.local
npx auth secret
```

`npx auth secret` writes `AUTH_SECRET` into `.env.local`. Then fill in the rest:

| Variable                                   | Notes                                                |
| ------------------------------------------ | ---------------------------------------------------- |
| `DATABASE_URL`                             | Matches the Docker database by default.              |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`     | From your Google OAuth client.                       |
| `OLLAMA_MODEL`, `OLLAMA_EMBED_MODEL`       | The text and embedding models.                       |
| `OLLAMA_NUM_CTX`                           | The model's context size. Defaults to 8192.          |
| `REACHER_URL`                              | Where Reacher runs.                                  |
| `REACHER_FROM_EMAIL`, `REACHER_HELLO_NAME` | The sender identity Reacher uses for mailbox checks. |
| `SMTP_INTERVAL_SECONDS`                    | Seconds between mailbox checks. Defaults to 12.      |

For Google sign-in, open your OAuth client in Google Cloud Console and add:

- **Authorized redirect URIs:** `http://localhost:3000/api/auth/callback/google` and `http://localhost:3000/api/google/callback`
- **Authorized JavaScript origin:** `http://localhost:3000`

The app must run on port 3000 for this to match.

Calendar and sending use the same OAuth client. In the same Google Cloud project:

- Enable the **Google Calendar API** and the **Gmail API**.
- Add the `.../auth/calendar.readonly` and `.../auth/gmail.send` scopes to the OAuth consent screen.
- While the app is in testing mode, add each user's Google account as a test user.

Each permission is asked for only when it's first needed: Calendar on the Calendar page, sending on a draft. Ithaka can read your calendar and send mail, but never read your inbox. The Google token is stored encrypted, and Disconnect revokes it.

### 2. Start the services

```powershell
npm run db:up
npm run db:migrate
```

```powershell
ollama pull qwen3.5:4b-q4_K_M
ollama pull nomic-embed-text
```

```powershell
docker run -d --name reacher-backend -p 8080:8080 reacherhq/backend:latest
```

The first `db:up` builds a Postgres 17 image with pgvector. Reacher needs outbound port 25, which many home ISPs block, so its results can come back "unknown" on a home connection.

### 3. Add startups and an admin

```powershell
npm run admin:create
npm run db:seed
```

`admin:create` prompts for a username and password. Sign in at http://localhost:3000/admin to import more startups and founders, by pasting a list or uploading JSON.

### 4. Run it

Run each of these in its own terminal:

```powershell
npm run dev
```

```powershell
npm run worker
```

```powershell
npm run worker:index
```

- `npm run dev` serves the app at http://localhost:3000.
- `npm run worker` runs startup research, the GitHub lookup and email verification.
- `npm run worker:index` runs resume and startup indexing, plus the match reasons. It uses Ollama, so expect it to use a lot of RAM.

## Scripts

| Script                  | What it does                                                            |
| ----------------------- | ----------------------------------------------------------------------- |
| `dev`, `build`, `start` | Run, build or serve the Next.js app                                     |
| `lint`                  | ESLint                                                                  |
| `db:up`, `db:down`      | Start or stop the Postgres container. Data persists in a Docker volume. |
| `db:generate`           | Create a migration after editing `src/db/schema.ts`                     |
| `db:migrate`            | Apply migrations                                                        |
| `db:studio`             | Browse the database in Drizzle Studio                                   |
| `db:seed`               | Load the startups in `src/db/seed/startups.json`                        |
| `admin:create`          | Create an admin account                                                 |
| `worker`                | Research, GitHub lookup and email verification worker                   |
| `worker:index`          | Indexing and match-reason worker (uses Ollama)                          |
| `index:queue`           | Re-queue indexing for every profile and startup                         |
| `research:queue`        | Re-queue website research for startups                                  |
| `verify:requeue`        | Re-queue email verification                                             |

## Project layout

```
src/
  app/                  Pages: landing, login, onboarding, dashboard, drafts, admin
  components/
    landing/            Landing page sections and live demos
    ui/                 shadcn/ui components themed with the project's tokens
  db/                   Drizzle schema and seed scripts
  lib/
    resume/             PDF sections and LLM extraction
    matching/           Taxonomy, ranking (BM25 + RRF) and match reasons
    drafting/           Email templates and recipient lookup
    queue/              pg-boss queue names and job types
  worker/               Background jobs: research, GitHub, verification, indexing
drizzle/                SQL migrations
docker/db/              Postgres and pgvector image
```

## Privacy

Your resume is parsed and analysed by models running on your own machine. It is never sent to an outside AI service. Mailbox checks don't send any email. Ithaka sends an email only when you confirm it, from your own Gmail.

## License

Ithaka's own code is released under the [MIT License](LICENSE).

Some of what it uses comes under other licenses:

| Component | License | What it means here |
| --- | --- | --- |
| [docmarrow](https://www.npmjs.com/package/docmarrow), the resume PDF parser | AGPL-3.0-or-later | It runs inside the app, so anyone who hosts Ithaka for other people must offer them the full source, changes included. |
| [Reacher](https://github.com/reacherhq/check-if-email-exists) (`reacherhq/backend`) | AGPL-3.0, or a paid commercial license | It runs as a separate service. Read its terms before using it in a commercial product. |
| [sharp](https://github.com/lovell/sharp)'s libvips binaries | LGPL-3.0-or-later | Loaded as a shared library by Next.js image handling; no action needed. |
| [Ollama](https://github.com/ollama/ollama) | MIT | Runs as a separate service. |
| Qwen 3.5 and `nomic-embed-text` | Apache-2.0 | Downloaded by Ollama, never bundled. Check each model card before redistributing a model. |
| PostgreSQL and [pgvector](https://github.com/pgvector/pgvector) | PostgreSQL License | Runs as a separate service. |
