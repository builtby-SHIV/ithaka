import { eq } from "drizzle-orm";
import type { PgBoss } from "pg-boss";
import { founders, startups } from "../db/schema";
import { RESEARCH_STARTUP, VERIFY_FOUNDER, type ResearchStartupJob, type VerifyFounderJob } from "../lib/queue/boss";
import type { WorkerDb } from "./db";

export async function enrichStartup(db: WorkerDb, boss: PgBoss, startupId: string): Promise<string> {
  const [startup] = await db.select({ id: startups.id }).from(startups).where(eq(startups.id, startupId)).limit(1);
  if (!startup) return "startup no longer exists";

  await boss.send(RESEARCH_STARTUP, { startupId } satisfies ResearchStartupJob, { singletonKey: startupId });

  const team = await db.select({ id: founders.id }).from(founders).where(eq(founders.startupId, startupId));
  if (team.length) {
    await boss.insert(
      VERIFY_FOUNDER,
      team.map((f) => ({ data: { founderId: f.id } satisfies VerifyFounderJob, singletonKey: f.id })),
    );
  }
  return `research queued, ${team.length} founders queued for verification`;
}
