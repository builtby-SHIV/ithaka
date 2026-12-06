import { config } from "dotenv";
import { env } from "../env";
import { startBoss, ENRICH_STARTUP, VERIFY_FOUNDER, type EnrichStartupJob, type VerifyFounderJob } from "../lib/queue/boss";
import { createWorkerDb } from "./db";
import { enrichStartup, webSearchNotConfigured } from "./enrich";
import { verifyFounder } from "./verify";

config({ path: ".env.local" });

async function main() {
  const { SMTP_SENDER, SMTP_INTERVAL_SECONDS } = env();
  const { db, close } = createWorkerDb();
  const boss = await startBoss();

  await boss.work<EnrichStartupJob>(ENRICH_STARTUP, { localConcurrency: 2 }, async ([job]) => {
    const outcome = await enrichStartup(db, boss, webSearchNotConfigured, job.data.startupId);
    console.log(`[enrich] ${job.data.startupId}: ${outcome}`);
  });

  await boss.work<VerifyFounderJob>(VERIFY_FOUNDER, async ([job]) => {
    try {
      const outcome = await verifyFounder(db, job.data.founderId, job.signal);
      console.log(`[verify] ${job.data.founderId}: ${outcome}`);
    } catch (e) {
      console.warn(`[verify] ${job.data.founderId} attempt ${job.retryCount + 1} failed: ${e instanceof Error ? e.message : e}`);
      throw e;
    }
  });

  console.log(`worker started (sender "${SMTP_SENDER}", one SMTP probe every ${SMTP_INTERVAL_SECONDS}s)`);

  const shutdown = async () => {
    console.log("stopping worker...");
    await boss.stop({ graceful: true, timeout: 30_000 });
    await close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
