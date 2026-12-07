import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import { isNotNull, or, sql } from "drizzle-orm";
import postgres from "postgres";
import * as schema from "../schema";
import { env } from "../../env";
import { startBoss, INDEX_CANDIDATE, INDEX_STARTUP, type IndexCandidateJob, type IndexStartupJob } from "../../lib/queue/boss";

config({ path: ".env.local" });

async function main() {
  const client = postgres(env().DATABASE_URL, { max: 1 });
  const db = drizzle(client, { schema });
  const boss = await startBoss({ supervise: false, schedule: false });
  try {
    const users = await db.select({ id: schema.users.id }).from(schema.users);
    const startups = await db
      .select({ id: schema.startups.id })
      .from(schema.startups)
      .where(or(isNotNull(schema.startups.description), sql`cardinality(${schema.startups.tags}) > 0`));

    const candidateJobs = users.map((u) => ({ data: { userId: u.id } satisfies IndexCandidateJob, singletonKey: u.id }));
    const startupJobs = startups.map((s) => ({ data: { startupId: s.id } satisfies IndexStartupJob, singletonKey: s.id }));
    const queuedCandidates = candidateJobs.length
      ? ((await boss.insert(INDEX_CANDIDATE, candidateJobs, { returnId: true }))?.length ?? 0)
      : 0;
    const queuedStartups = startupJobs.length
      ? ((await boss.insert(INDEX_STARTUP, startupJobs, { returnId: true }))?.length ?? 0)
      : 0;

    console.log(
      `candidates: ${users.length} (${queuedCandidates} queued), startups with a description or tags: ${startups.length} (${queuedStartups} queued)`,
    );
  } finally {
    await boss.stop();
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
