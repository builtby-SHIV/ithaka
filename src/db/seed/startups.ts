import { inArray, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { fromDrizzle, type PgBoss } from "pg-boss";
import * as schema from "../schema";
import { ENRICH_STARTUP, VERIFY_FOUNDER, type EnrichStartupJob, type VerifyFounderJob } from "../../lib/queue/boss";

export type SeedStartup = { name: string; founders: string[]; website?: string; github?: string };

export type SeedResult = {
  startups: number;
  startupsAdded: number;
  startupsUpdated: number;
  founders: number;
  foundersAdded: number;
  jobsQueued: number;
};

const EMPTY: SeedResult = { startups: 0, startupsAdded: 0, startupsUpdated: 0, founders: 0, foundersAdded: 0, jobsQueued: 0 };

export async function seedStartups(
  db: PostgresJsDatabase<typeof schema>,
  rows: SeedStartup[],
  boss?: PgBoss,
): Promise<SeedResult> {
  const { startups, founders } = schema;
  if (rows.length === 0) return EMPTY;

  return db.transaction(async (tx) => {
    const changed = await tx
      .insert(startups)
      .values(rows.map((s) => ({ name: s.name, website: s.website ?? null, github: s.github ?? null })))
      .onConflictDoUpdate({
        target: startups.name,
        set: {
          website: sql`coalesce(${startups.website}, excluded.website)`,
          github: sql`coalesce(${startups.github}, excluded.github)`,
        },
        setWhere: sql`(${startups.website} is null and excluded.website is not null) or (${startups.github} is null and excluded.github is not null)`,
      })
      .returning({ id: startups.id, inserted: sql<boolean>`xmax = 0` });

    const saved = await tx
      .select({ id: startups.id, name: startups.name })
      .from(startups)
      .where(
        inArray(
          startups.name,
          rows.map((s) => s.name),
        ),
      );
    const idByName = new Map(saved.map((s) => [s.name, s.id]));

    const founderRows = rows.flatMap((s) => s.founders.map((name) => ({ name, startupId: idByName.get(s.name)! })));
    const foundersAdded = founderRows.length
      ? await tx
          .insert(founders)
          .values(founderRows)
          .onConflictDoNothing({ target: [founders.startupId, founders.name] })
          .returning({ id: founders.id, startupId: founders.startupId })
      : [];

    const enrichIds = new Set(changed.map((c) => c.id));
    const enrichJobs = [...enrichIds].map((startupId) => ({
      data: { startupId } satisfies EnrichStartupJob,
      singletonKey: startupId,
    }));
    const verifyJobs = foundersAdded
      .filter((f) => !enrichIds.has(f.startupId))
      .map((f) => ({ data: { founderId: f.id } satisfies VerifyFounderJob, singletonKey: f.id }));

    let jobsQueued = 0;
    if (boss) {
      const db = fromDrizzle(tx, sql);
      if (enrichJobs.length) jobsQueued += (await boss.insert(ENRICH_STARTUP, enrichJobs, { db, returnId: true }))?.length ?? 0;
      if (verifyJobs.length) jobsQueued += (await boss.insert(VERIFY_FOUNDER, verifyJobs, { db, returnId: true }))?.length ?? 0;
    }

    const inserted = changed.filter((c) => c.inserted).length;
    return {
      startups: rows.length,
      startupsAdded: inserted,
      startupsUpdated: changed.length - inserted,
      founders: founderRows.length,
      foundersAdded: foundersAdded.length,
      jobsQueued,
    };
  });
}
