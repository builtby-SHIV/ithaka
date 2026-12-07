import { config } from "dotenv";
import { env } from "../env";
import {
  startBoss,
  INDEX_CANDIDATE,
  INDEX_STARTUP,
  RESEARCH_STARTUP,
  REFRESH_MATCHES,
  type IndexCandidateJob,
  type RefreshMatchesJob,
  type ResearchStartupJob,
  type IndexStartupJob,
} from "../lib/queue/boss";
import { isNotNull } from "drizzle-orm";
import type { PgBoss } from "pg-boss";
import { users } from "../db/schema";
import { createWorkerDb, type WorkerDb } from "./db";
import { refreshMatches } from "./refresh-matches";
import { indexCandidate } from "./index-candidate";
import { indexStartup } from "./index-startup";
import { researchStartup } from "./research";

config({ path: ".env.local" });

const REFRESH_DELAY_SECONDS = 60;

async function queueRefresh(boss: PgBoss, userIds: string[], startAfter = 0) {
  if (!userIds.length) return;
  await boss.insert(
    REFRESH_MATCHES,
    userIds.map((userId) => ({ data: { userId } satisfies RefreshMatchesJob, singletonKey: userId, startAfter })),
  );
}

async function indexedUserIds(db: WorkerDb): Promise<string[]> {
  const rows = await db.select({ id: users.id }).from(users).where(isNotNull(users.indexedAt));
  return rows.map((r) => r.id);
}

async function main() {
  const { OLLAMA_MODEL, OLLAMA_EMBED_MODEL } = env();
  const { db, close } = createWorkerDb();
  const boss = await startBoss();

  await boss.work<IndexCandidateJob>(INDEX_CANDIDATE, async ([job]) => {
    const started = Date.now();
    const outcome = await indexCandidate(db, job.data.userId);
    console.log(`[index-candidate] ${job.data.userId}: ${outcome} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
    await queueRefresh(boss, [job.data.userId]);
  });

  await boss.work<IndexStartupJob>(INDEX_STARTUP, async ([job]) => {
    const started = Date.now();
    const outcome = await indexStartup(db, job.data.startupId);
    console.log(`[index-startup] ${job.data.startupId}: ${outcome} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
    await queueRefresh(boss, await indexedUserIds(db), REFRESH_DELAY_SECONDS);
  });

  await boss.work<RefreshMatchesJob>(REFRESH_MATCHES, async ([job]) => {
    const started = Date.now();
    const outcome = await refreshMatches(db, job.data.userId);
    console.log(`[refresh-matches] ${job.data.userId}: ${outcome} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
  });

  await boss.work<ResearchStartupJob>(RESEARCH_STARTUP, async ([job]) => {
    const started = Date.now();
    const outcome = await researchStartup(db, boss, job.data.startupId);
    console.log(`[research] ${job.data.startupId}: ${outcome} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
  });

  console.log(`indexer started (tags: ${OLLAMA_MODEL ?? "OLLAMA_MODEL not set"}, embeddings: ${OLLAMA_EMBED_MODEL})`);

  const shutdown = async () => {
    console.log("stopping indexer...");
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
