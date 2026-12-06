import { PgBoss, type ConstructorOptions } from "pg-boss";
import { env } from "@/env";

export const ENRICH_STARTUP = "enrich-startup";
export const VERIFY_FOUNDER = "verify-founder";

export type EnrichStartupJob = { startupId: string };
export type VerifyFounderJob = { founderId: string };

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
