import { eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { candidateTags, chunkKind, startupTags, startups, type ChunkKind, type MatchFit } from "../../db/schema";
import type { WorkerDb } from "../../worker/db";
import { tagMentions } from "./taxonomy";

const TOP_CHUNKS = 2;
const CLOSEST_ITEMS = 2;
const RRF_K = 60;
const BM25_K1 = 1.2;
const BM25_B = 0.75;
const TAGGED_TERM_FREQUENCY = 1;
const MAX_SHARED = 5;
const FIT_THRESHOLDS = { strong: 0.65, good: 0.62 };

export type Fit = MatchFit;

export type StartupMatch = {
  id: string;
  name: string;
  website: string | null;
  rank: number;
  rrf: number;
  semantic: number;
  semanticRank: number;
  bm25: number;
  bm25Rank: number | null;
  fit: Fit;
  shared: string[];
  closest: { kind: ChunkKind; text: string }[];
};

const simRow = z.object({
  id: z.uuid(),
  semantic: z.coerce.number(),
  closestKinds: z.array(z.enum(chunkKind.enumValues)).nullable(),
  closestTexts: z.array(z.string()).nullable(),
});

type Doc = { id: string; termFrequency: Map<string, number>; length: number };

function rankOf<T>(items: T[], score: (item: T) => number): Map<T, number> {
  const sorted = [...items].sort((a, b) => score(b) - score(a));
  return new Map(sorted.map((item, i) => [item, i + 1]));
}

function fitFor(semantic: number): Fit {
  if (semantic >= FIT_THRESHOLDS.strong) return "strong";
  if (semantic >= FIT_THRESHOLDS.good) return "good";
  return "weak";
}

export function bm25(
  query: Map<string, number>,
  docs: Doc[],
): Map<string, { score: number; contributions: Map<string, number> }> {
  const n = docs.length;
  const avgLength = n ? docs.reduce((sum, d) => sum + d.length, 0) / n : 0;
  const docFrequency = new Map<string, number>();
  for (const doc of docs) for (const term of doc.termFrequency.keys()) docFrequency.set(term, (docFrequency.get(term) ?? 0) + 1);

  return new Map(
    docs.map((doc) => {
      const contributions = new Map<string, number>();
      let score = 0;
      for (const [term, queryWeight] of query) {
        const tf = doc.termFrequency.get(term) ?? 0;
        if (tf === 0) continue;
        const df = docFrequency.get(term) ?? 0;
        const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
        const norm = avgLength > 0 ? 1 - BM25_B + (BM25_B * doc.length) / avgLength : 1;
        const part = queryWeight * idf * ((tf * (BM25_K1 + 1)) / (tf + BM25_K1 * norm));
        contributions.set(term, part);
        score += part;
      }
      return [doc.id, { score, contributions }];
    }),
  );
}

export async function rankStartups(db: WorkerDb, userId: string, limit = 10): Promise<StartupMatch[]> {
  const rows = await db.execute(sql`
    with sims as (
      select s.id,
             c.kind,
             c.text,
             1 - (c.embedding <=> s.embedding) as sim,
             row_number() over (partition by s.id order by c.embedding <=> s.embedding) as rn,
             row_number() over (partition by s.id, c.kind = 'profile' order by c.embedding <=> s.embedding) as item_rn
      from startups s
      join profile_chunks c on c.model = s.embedding_model
      where c.user_id = ${userId} and s.embedding is not null
    )
    select id,
           (avg(sim) filter (where rn <= ${TOP_CHUNKS}))::float8 as semantic,
           array_agg(kind::text order by item_rn) filter (where kind <> 'profile' and item_rn <= ${CLOSEST_ITEMS}) as "closestKinds",
           array_agg(text order by item_rn) filter (where kind <> 'profile' and item_rn <= ${CLOSEST_ITEMS}) as "closestTexts"
    from sims group by id
  `);
  const sims = z.array(simRow).parse([...rows]);
  if (sims.length === 0) return [];
  const ids = sims.map((s) => s.id);

  const [mine, theirs, info] = await Promise.all([
    db.select().from(candidateTags).where(eq(candidateTags.userId, userId)),
    db.select().from(startupTags).where(inArray(startupTags.startupId, ids)),
    db
      .select({
        id: startups.id,
        name: startups.name,
        website: startups.website,
        description: startups.description,
        tags: startups.tags,
      })
      .from(startups)
      .where(inArray(startups.id, ids)),
  ]);

  const query = new Map(mine.map((t) => [t.tag, t.weight]));
  const taggedBy = new Map<string, Set<string>>();
  for (const t of theirs) taggedBy.set(t.startupId, (taggedBy.get(t.startupId) ?? new Set()).add(t.tag));

  const docs: Doc[] = info.map((s) => {
    const text = [s.description ?? "", ...(s.tags ?? [])].join(". ");
    const tagged = taggedBy.get(s.id) ?? new Set<string>();
    const termFrequency = new Map<string, number>();
    for (const term of query.keys()) {
      const tf = tagMentions(term, text) + (tagged.has(term) ? TAGGED_TERM_FREQUENCY : 0);
      if (tf > 0) termFrequency.set(term, tf);
    }
    const length = Math.max(1, text.split(/\s+/).filter(Boolean).length);
    return { id: s.id, termFrequency, length };
  });

  const lexical = bm25(query, docs);
  const withKeywords = sims.filter((s) => (lexical.get(s.id)?.score ?? 0) > 0);
  const semanticRanks = rankOf(sims, (s) => s.semantic);
  const bm25Ranks = rankOf(withKeywords, (s) => lexical.get(s.id)!.score);
  const meta = new Map(info.map((i) => [i.id, i]));

  return sims
    .map((s) => {
      const semanticRank = semanticRanks.get(s)!;
      const bm25Rank = bm25Ranks.get(s) ?? null;
      const keyword = lexical.get(s.id);
      const rrf = 1 / (RRF_K + semanticRank) + (bm25Rank ? 1 / (RRF_K + bm25Rank) : 0);
      const shared = [...(keyword?.contributions ?? [])]
        .sort((a, b) => b[1] - a[1])
        .slice(0, MAX_SHARED)
        .map(([tag]) => tag);
      return {
        id: s.id,
        name: meta.get(s.id)?.name ?? "",
        website: meta.get(s.id)?.website ?? null,
        rank: 0,
        rrf,
        semantic: s.semantic,
        semanticRank,
        bm25: keyword?.score ?? 0,
        bm25Rank,
        fit: fitFor(s.semantic),
        shared,
        closest: (s.closestKinds ?? []).map((kind, i) => ({ kind, text: s.closestTexts?.[i] ?? "" })).filter((c) => c.text),
      };
    })
    .sort((a, b) => b.rrf - a.rrf || a.semanticRank - b.semanticRank)
    .slice(0, limit)
    .map((m, i) => ({ ...m, rank: i + 1 }));
}
