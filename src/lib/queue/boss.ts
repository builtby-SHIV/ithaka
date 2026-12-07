import { PgBoss, type ConstructorOptions } from "pg-boss";
import { env } from "@/env";

export const ENRICH_STARTUP = "enrich-startup";
export const VERIFY_FOUNDER = "verify-founder";
export const INDEX_CANDIDATE = "index-candidate";
export const INDEX_STARTUP = "index-startup";
export const RESEARCH_STARTUP = "research-startup";
export const REFRESH_MATCHES = "refresh-matches";

export type EnrichStartupJob = { startupId: string };
export type VerifyFounderJob = { founderId: string };
export type IndexCandidateJob = { userId: string };
export type IndexStartupJob = { startupId: string };
export type ResearchStartupJob = { startupId: string };
export type RefreshMatchesJob = { userId: string };

const QUEUES = [
  { name: ENRICH_STARTUP, retryLimit: 3, retryDelay: 60, retryBackoff: true, expireInSeconds: 15 * 60, heartbeatSeconds: 120 },
  {
    name: VERIFY_FOUNDER,
    retryLimit: 6,
    retryDelay: 30 * 60,
    retryBackoff: true,
    expireInSeconds: 2 * 60 * 60,
    heartbeatSeconds: 120,
  },
  {
    name: INDEX_CANDIDATE,
    retryLimit: 2,
    retryDelay: 5 * 60,
    retryBackoff: true,
    expireInSeconds: 60 * 60,
    heartbeatSeconds: 120,
  },
  {
    name: RESEARCH_STARTUP,
    retryLimit: 2,
    retryDelay: 10 * 60,
    retryBackoff: true,
    expireInSeconds: 30 * 60,
    heartbeatSeconds: 120,
  },
  { name: INDEX_STARTUP, retryLimit: 2, retryDelay: 5 * 60, retryBackoff: true, expireInSeconds: 30 * 60, heartbeatSeconds: 120 },
  {
    name: REFRESH_MATCHES,
    retryLimit: 2,
    retryDelay: 5 * 60,
    retryBackoff: true,
    expireInSeconds: 30 * 60,
    heartbeatSeconds: 120,
  },
] as const;

export async function startBoss(options: Partial<ConstructorOptions> = {}): Promise<PgBoss> {
  const boss = new PgBoss({ connectionString: env().DATABASE_URL, ...options });
  boss.on("error", (e) => console.error("pg-boss error:", e));
  await boss.start();
  for (const { name, ...queue } of QUEUES) {
    if (!(await boss.getQueue(name))) await boss.createQueue(name, { policy: "stately", ...queue });
  }
  return boss;
}
