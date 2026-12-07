import { eq } from "drizzle-orm";
import { startupTags, startups, type TagKind } from "../db/schema";
import { embed } from "../lib/ollama";
import { STARTUP_PREFIX, TagWeights, llmTags } from "../lib/matching/tagging";
import { normalizeTag } from "../lib/matching/taxonomy";
import { env } from "../env";
import type { WorkerDb } from "./db";

const OWN_TAG_WEIGHT = 1.5;
const LLM_TAG_WEIGHT = 1;

export async function indexStartup(db: WorkerDb, startupId: string): Promise<string> {
  const [startup] = await db.select().from(startups).where(eq(startups.id, startupId)).limit(1);
  if (!startup) return "startup no longer exists";

  const ownTags = startup.tags ?? [];
  if (!startup.description?.trim() && ownTags.length === 0) return "skipped: no description or tags yet";

  const doc = [startup.name, startup.description?.trim(), ownTags.length ? `Tags: ${ownTags.join(", ")}` : null]
    .filter(Boolean)
    .join(". ");

  const weights = new TagWeights();
  weights.add(
    ownTags.map(normalizeTag).filter((t): t is string => t !== undefined),
    OWN_TAG_WEIGHT,
  );
  weights.add(await llmTags("startup", doc, "all"), LLM_TAG_WEIGHT);

  const [vector] = await embed([`${STARTUP_PREFIX}${doc}`]);
  const tagRows: { startupId: string; tag: string; kind: TagKind; weight: number }[] = weights
    .rows()
    .map((r) => ({ startupId, ...r }));

  await db.transaction(async (tx) => {
    await tx.delete(startupTags).where(eq(startupTags.startupId, startupId));
    if (tagRows.length) await tx.insert(startupTags).values(tagRows);
    await tx
      .update(startups)
      .set({ embedding: vector, embeddingModel: env().OLLAMA_EMBED_MODEL, indexedAt: new Date() })
      .where(eq(startups.id, startupId));
  });

  return `${tagRows.length} tags, embedded`;
}
