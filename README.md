# Ithaka

**Before you email a founder, open Ithaka.**

Ithaka is a cold-email assistant for people looking for work at startups. You upload your resume. Ithaka ranks startups by how close their work is to what you've built, finds the founder's real email address, and writes a first draft from facts on your resume and their website. You edit it and send it yourself. Ithaka never sends anything.

Everything runs on your own machine with open-source models. No paid APIs or API keys are needed.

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
- Any `[placeholder]` left in the draft is flagged before you send.

## Tech stack

| Area         | Tools                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| App          | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui                                       |
| Auth         | Auth.js (NextAuth v5): Google and email/password, JWT sessions. Google Calendar through its REST API, read-only |
| Data         | Postgres 17 with pgvector (Docker), Drizzle ORM, zod                                                            |
| Jobs         | pg-boss queues run by two Node workers                                                                          |
| AI           | Ollama: `qwen3.5:4b-q4_K_M` for text, `nomic-embed-text` for embeddings                                         |
| Email checks | Reacher (`reacherhq/backend`), DNS MX lookups, GitHub REST API                                                  |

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

- **Authorized redirect URIs:** `http://localhost:3000/api/auth/callback/google` and `http://localhost:3000/api/calendar/callback`
- **Authorized JavaScript origin:** `http://localhost:3000`

The app must run on port 3000 for this to match.

The Calendar page reads your meetings with the same OAuth client. In the same Google Cloud project, enable the **Google Calendar API**, and add the `.../auth/calendar.readonly` scope to the OAuth consent screen. While the app is in testing mode, add your Google account as a test user. Ithaka only reads the calendar and stores the Google token encrypted.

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

Your resume is parsed and analysed by models running on your own machine. It is never sent to an outside AI service. Mailbox checks don't send any email, and Ithaka never sends email on your behalf.
