import { eq, inArray } from "drizzle-orm";
import { matches, startups, users, type Match } from "../db/schema";
import { env } from "../env";
import { rankStartups } from "../lib/matching/rank";
import { closestLabel, matchReason } from "../lib/matching/reasons";
import type { WorkerDb } from "./db";

export const MATCH_LIMIT = 10;
const REASON_VERSION = "2";

export async function refreshMatches(db: WorkerDb, userId: string): Promise<string> {
  const [user] = await db.select({ indexedAt: users.indexedAt }).from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return "user no longer exists";
  if (!user.indexedAt) return "profile not indexed yet";

  const ranked = await rankStartups(db, userId, MATCH_LIMIT);
  const ids = ranked.map((m) => m.id);
  const [info, previous] = await Promise.all([
    ids.length
      ? db
          .select({ id: startups.id, description: startups.description, tags: startups.tags, indexedAt: startups.indexedAt })
          .from(startups)
          .where(inArray(startups.id, ids))
      : Promise.resolve([]),
    db
      .select({ startupId: matches.startupId, reason: matches.reason, reasonKey: matches.reasonKey })
      .from(matches)
      .where(eq(matches.userId, userId)),
  ]);
  const byId = new Map(info.map((s) => [s.id, s]));
  const cached = new Map(previous.map((p) => [p.startupId, p]));
  const model = env().OLLAMA_MODEL ?? "none";

  let generated = 0;
  let failed = 0;
  const rows: Omit<Match, "computedAt">[] = [];
  for (const m of ranked) {
    const startup = byId.get(m.id);
    const label = m.closest.length ? closestLabel(m.closest[0].kind, m.closest[0].text) : null;
    const key = [
      REASON_VERSION,
      user.indexedAt.toISOString(),
      startup?.indexedAt?.toISOString() ?? "",
      m.fit,
      m.closest.map((c) => closestLabel(c.kind, c.text)).join(";"),
      m.shared.join(","),
      model,
    ].join("|");
    const hit = cached.get(m.id);
    let reason = hit?.reasonKey === key ? hit.reason : null;
    if (!reason) {
      try {
        reason = await matchReason({
          startupName: m.name,
          description: startup?.description ?? null,
          tags: startup?.tags ?? [],
          fit: m.fit,
          closest: m.closest,
          shared: m.shared,
        });
        generated++;
      } catch (e) {
        failed++;
        console.error(`[refresh-matches] reason for ${m.name} failed:`, e instanceof Error ? e.message : e);
      }
    }
    rows.push({
      userId,
      startupId: m.id,
      rank: m.rank,
      rrf: m.rrf,
      semantic: m.semantic,
      semanticRank: m.semanticRank,
      bm25: m.bm25,
      bm25Rank: m.bm25Rank,
      fit: m.fit,
      shared: m.shared,
      closestKind: m.closest[0]?.kind ?? null,
      closestLabel: label,
      reason,
      reasonKey: reason ? key : null,
    });
  }

  await db.transaction(async (tx) => {
    await tx.delete(matches).where(eq(matches.userId, userId));
    if (rows.length) await tx.insert(matches).values(rows);
    await tx.update(users).set({ matchedAt: new Date() }).where(eq(users.id, userId));
  });

  const summary = `${rows.length} matches, ${generated} reasons written, ${rows.length - generated - failed} reused, ${failed} failed`;
  if (failed) throw new Error(`${summary}; retrying later for the missing reasons`);
  return summary;
}
