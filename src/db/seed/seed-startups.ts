import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../schema";
import { env } from "../../env";
import { readFileSync } from "node:fs";
import { parseSeedInput, seedListSchema, type ParsedSeed } from "../../lib/admin/seed-input";
import { startBoss } from "../../lib/queue/boss";
import { seedStartups } from "./startups";
import data from "./startups.json";

config({ path: ".env.local" });

async function main() {
  const file = process.argv[2];
  const parsed: ParsedSeed = file
    ? parseSeedInput(readFileSync(file, "utf8"))
    : { ok: true, startups: seedListSchema.parse(data) };
  if (!parsed.ok) throw new Error(parsed.error);
  const { startups } = parsed;
  const client = postgres(env().DATABASE_URL, { max: 1 });
  const boss = await startBoss({ supervise: false, schedule: false });
  try {
    const result = await seedStartups(drizzle(client, { schema }), startups, boss);
    console.log(
      `startups: ${result.startups} (${result.startupsAdded} new), founders: ${result.founders} (${result.foundersAdded} new), updated: ${result.startupsUpdated}, jobs queued: ${result.jobsQueued}`,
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
