import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { z } from "zod";
import { env } from "../../env";
import { startBoss, VERIFY_FOUNDER, type VerifyFounderJob } from "../../lib/queue/boss";

config({ path: ".env.local" });

const row = z.object({ id: z.uuid() });

async function main() {
  const client = postgres(env().DATABASE_URL, { max: 1 });
  const boss = await startBoss({ supervise: false, schedule: false });
  try {
    const rows = await drizzle(client).execute(sql`
      select f.id from founders f
      where not exists (select 1 from founder_emails e where e.founder_id = f.id and e.label = 'valid')
    `);
    const ids = z
      .array(row)
      .parse(rows)
      .map((r) => r.id);
    const queued = ids.length
      ? await boss.insert(
          VERIFY_FOUNDER,
          ids.map((founderId) => ({ data: { founderId } satisfies VerifyFounderJob, singletonKey: founderId })),
          { returnId: true },
        )
      : [];
    console.log(`${ids.length} founders without a valid email, ${queued?.length ?? 0} newly queued`);
  } finally {
    await boss.stop();
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
