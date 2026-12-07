import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import { isNull } from "drizzle-orm";
import postgres from "postgres";
import * as schema from "../schema";
import { env } from "../../env";
import { startBoss, RESEARCH_STARTUP, type ResearchStartupJob } from "../../lib/queue/boss";

config({ path: ".env.local" });

async function main() {
  const all = process.argv.includes("--all");
  const client = postgres(env().DATABASE_URL, { max: 1 });
  const db = drizzle(client, { schema });
  const boss = await startBoss({ supervise: false, schedule: false });
  try {
    const rows = await db
      .select({ id: schema.startups.id })
      .from(schema.startups)
      .where(all ? undefined : isNull(schema.startups.description));
    const jobs = rows.map((r) => ({ data: { startupId: r.id } satisfies ResearchStartupJob, singletonKey: r.id }));
    const queued = jobs.length ? ((await boss.insert(RESEARCH_STARTUP, jobs, { returnId: true }))?.length ?? 0) : 0;
    console.log(`${rows.length} startups ${all ? "in total" : "without a description"}, ${queued} queued for research`);
  } finally {
    await boss.stop();
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
