import { eq } from "drizzle-orm";
import type { PgBoss } from "pg-boss";
import { founders, startups, type Startup } from "../db/schema";
import { VERIFY_FOUNDER, type VerifyFounderJob } from "../lib/queue/boss";
import type { WorkerDb } from "./db";

export type StartupProfile = { description?: string; tags?: string[]; website?: string };

export type WebSearch = (startup: Startup) => Promise<StartupProfile | null>;

export const webSearchNotConfigured: WebSearch = async () => null;

export async function enrichStartup(db: WorkerDb, boss: PgBoss, search: WebSearch, startupId: string): Promise<string> {
  const [startup] = await db.select().from(startups).where(eq(startups.id, startupId)).limit(1);
  if (!startup) return "startup no longer exists";

  const profile = await search(startup);
  if (profile) {
    await db
      .update(startups)
      .set({
        description: profile.description ?? startup.description,
        tags: profile.tags ?? startup.tags,
        website: startup.website ?? profile.website ?? null,
      })
      .where(eq(startups.id, startupId));
  }

  const team = await db.select({ id: founders.id }).from(founders).where(eq(founders.startupId, startupId));
  if (team.length) {
    await boss.insert(
      VERIFY_FOUNDER,
      team.map((f) => ({ data: { founderId: f.id } satisfies VerifyFounderJob, singletonKey: f.id })),
    );
  }
  return `${profile ? "enriched" : "web search not configured"}, queued ${team.length} founders`;
}
