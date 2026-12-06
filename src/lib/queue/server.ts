import "server-only";
import type { PgBoss } from "pg-boss";
import { startBoss } from "./boss";

const globalForBoss = globalThis as unknown as { boss?: Promise<PgBoss> };

export function getBoss(): Promise<PgBoss> {
  globalForBoss.boss ??= startBoss({ supervise: false, schedule: false }).catch((e) => {
    globalForBoss.boss = undefined;
    throw e;
  });
  return globalForBoss.boss;
}
