# Ithaka

Cold emailing tool. Next.js (App Router) + TypeScript + NextAuth v5 + Drizzle + Postgres (Docker).

## Setup

Copy `.env.example` to `.env.local` and fill in `AUTH_SECRET` (`npx auth secret`), the Google OAuth
credentials and `OLLAMA_MODEL`. Then start Postgres 17 in Docker on :5432, apply the migrations and
run the app on http://localhost:3000:

```powershell
npm install
npm run db:up
npm run db:migrate
npm run dev
```

Google Cloud Console → OAuth client → **Authorized redirect URI** must be exactly
`http://localhost:3000/api/auth/callback/google` (NextAuth's callback route).

## Scripts

| script | what |
| --- | --- |
| `db:up` / `db:down` | start / stop the Postgres container (data persists in a Docker volume) |
| `db:generate` | create a migration after editing `src/db/schema.ts` |
| `db:migrate` | apply migrations |
| `db:studio` | browse the DB in Drizzle Studio |

## Data model

- `accounts`: login identity (email, password hash or Google id). Created at signup.
- `users`: confirmed profile. `id` is the PK and is the same id as the account. Every column is required.
  The row is created only when the user confirms their parsed resume.
- `experiences` / `projects`: `user_id` FK → `users.id`. Optional fields. `description` holds the
  resume text the user confirmed; `summary` is NULL until the Ollama model fills it in (not built yet).

## Flow

`/` → not logged in: `/login` → no confirmed profile: `/onboarding` (upload PDF → review/edit parsed
data → confirm & save) → `/dashboard`. "Edit profile" reopens `/onboarding` prefilled from the DB.

## Layout

- `src/auth.ts`: NextAuth config (Google + email/password, JWT sessions)
- `src/lib/profile.ts`: zod schema for the profile draft, shared by client and server
- `src/lib/resume/sections.ts`: PDF → `docmarrow` blocks → sections, by matching headings against
  keyword groups (e.g. work/experience/employment/internship → experience; tools/technologies/tech stack/skills → skills)
- `src/lib/resume/llm.ts` + `index.ts`: Ollama extracts the fields (3 parallel calls: profile, experiences, projects).
  Needs Ollama running and `OLLAMA_MODEL` set in `.env.local`.
- `src/app/api/resume/parse`: parses an uploaded PDF and returns the draft. **Stores nothing.**
- `src/app/onboarding`: upload + confirmation form; `actions.ts` saves on confirm (one transaction)
