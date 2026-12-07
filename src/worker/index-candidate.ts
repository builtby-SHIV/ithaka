import { eq } from "drizzle-orm";
import { candidateTags, experiences, profileChunks, projects, users, type TagKind } from "../db/schema";
import { embed } from "../lib/ollama";
import { CANDIDATE_PREFIX, TagWeights, llmTags } from "../lib/matching/tagging";
import { techTagsFromStack, techTagsFromText } from "../lib/matching/taxonomy";
import { env } from "../env";
import type { WorkerDb } from "./db";

const EXPERIENCE_WEIGHT = 1.5;
const PROJECT_WEIGHT = 1;
const STACK_WEIGHT = 1;
const ROLE_WEIGHT = 1;
const MAX_PROFILE_CHARS = 6000;

type Chunk = { kind: "profile" | "experience" | "project"; text: string };

const join = (parts: (string | null | undefined)[], sep = ". ") =>
  parts
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(sep);

export async function indexCandidate(db: WorkerDb, userId: string): Promise<string> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return "user no longer exists";

  const [exps, projs] = await Promise.all([
    db.select().from(experiences).where(eq(experiences.userId, userId)),
    db.select().from(projects).where(eq(projects.userId, userId)),
  ]);

  const items: (Chunk & { weight: number; stack: string | null })[] = [
    ...exps.map((e) => ({
      kind: "experience" as const,
      text: join([e.role && e.company ? `${e.role} at ${e.company}` : (e.role ?? e.company), e.description]),
      weight: EXPERIENCE_WEIGHT,
      stack: null,
    })),
    ...projs.map((p) => ({
      kind: "project" as const,
      text: join([p.name && `Project: ${p.name}`, p.techStack && `Tech: ${p.techStack}`, p.description]),
      weight: PROJECT_WEIGHT,
      stack: p.techStack,
    })),
  ].filter((i) => i.text);

  const weights = new TagWeights();
  for (const item of items) {
    weights.add([...new Set([...techTagsFromStack(item.stack), ...techTagsFromText(item.text)])], STACK_WEIGHT);
  }
  weights.add(await llmTags("candidate's job title or headline", user.role, "no-tech"), ROLE_WEIGHT);
  for (const item of items) {
    weights.add(await llmTags(item.kind === "experience" ? "work experience" : "project", item.text, "no-tech"), item.weight);
  }

  const profile = join(
    [
      user.role,
      exps.length ? `Experience: ${exps.map((e) => join([e.role, e.company], " at ")).join("; ")}` : null,
      projs.length ? `Projects: ${projs.map((p) => join([p.name, p.techStack], " using ")).join("; ")}` : null,
    ],
    ". ",
  ).slice(0, MAX_PROFILE_CHARS);
  const chunks: Chunk[] = [{ kind: "profile", text: profile }, ...items.map(({ kind, text }) => ({ kind, text }))];
  const vectors = await embed(chunks.map((c) => `${CANDIDATE_PREFIX}${c.text}`));
  const model = env().OLLAMA_EMBED_MODEL;
  const tagRows: { userId: string; tag: string; kind: TagKind; weight: number }[] = weights.rows().map((r) => ({ userId, ...r }));

  await db.transaction(async (tx) => {
    await tx.delete(candidateTags).where(eq(candidateTags.userId, userId));
    await tx.delete(profileChunks).where(eq(profileChunks.userId, userId));
    if (tagRows.length) await tx.insert(candidateTags).values(tagRows);
    await tx.insert(profileChunks).values(chunks.map((c, i) => ({ userId, ...c, embedding: vectors[i], model })));
    await tx.update(users).set({ indexedAt: new Date() }).where(eq(users.id, userId));
  });

  return `${tagRows.length} tags, ${chunks.length} embeddings`;
}
