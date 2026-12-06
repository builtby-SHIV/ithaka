import { sql } from "drizzle-orm";
import { z } from "zod";
import type { WorkerDb } from "./db";
import { env } from "../env";

const slotRow = z.object({ wait_ms: z.coerce.number() });

export async function acquireSmtpSlot(db: WorkerDb, signal?: AbortSignal): Promise<void> {
  const { SMTP_SENDER, SMTP_INTERVAL_SECONDS } = env();
  const interval = sql`make_interval(secs => ${SMTP_INTERVAL_SECONDS})`;
  const rows = await db.execute(sql`
    insert into smtp_budget (sender, next_slot) values (${SMTP_SENDER}, now() + ${interval})
    on conflict (sender) do update set next_slot = greatest(smtp_budget.next_slot, now()) + ${interval}
    returning greatest(0, extract(epoch from (smtp_budget.next_slot - ${interval} - now())) * 1000) as wait_ms
  `);
  const { wait_ms } = slotRow.parse(rows[0]);
  if (wait_ms > 0) await sleep(wait_ms, signal);
}

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}
