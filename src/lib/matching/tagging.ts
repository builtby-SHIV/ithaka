import { z } from "zod";
import { chatJson } from "@/lib/ollama";
import { DOMAIN_TAGS, TECH_TAGS, WORK_TAGS, evidenceSupports, tagKind, type TagKind } from "./taxonomy";

const MAX_TAGS_PER_TEXT = 8;
const MAX_TEXT_CHARS = 4000;
const MAX_EVIDENCE_CHARS = 150;

export type TagScope = "all" | "no-tech";

function allowedTags(scope: TagScope): [string, ...string[]] {
  const tags = scope === "all" ? [...TECH_TAGS, ...DOMAIN_TAGS, ...WORK_TAGS] : [...DOMAIN_TAGS, ...WORK_TAGS];
  return tags as [string, ...string[]];
}

function systemPrompt(scope: TagScope): string {
  return `You label software work and companies with tags from a fixed list.
Rules:
- Choose only tags from the allowed lists below. Never invent tags.
- Choose a tag only if the text directly shows it. For every tag, copy the exact words from the text that prove it into "evidence".
- If you cannot quote words from the text that prove a tag, leave that tag out.
- Prefer specific tags over generic ones. Return at most ${MAX_TAGS_PER_TEXT} tags. Return an empty list if nothing fits.
${scope === "all" ? `\nTechnology tags: ${TECH_TAGS.join(", ")}` : ""}
Domain tags: ${DOMAIN_TAGS.join(", ")}
Kind-of-work tags: ${WORK_TAGS.join(", ")}`;
}

const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "");

export async function llmTags(subject: string, text: string, scope: TagScope = "all"): Promise<string[]> {
  const trimmed = text.trim().slice(0, MAX_TEXT_CHARS);
  if (!trimmed) return [];
  const output = z.object({
    tags: z
      .array(z.object({ tag: z.enum(allowedTags(scope)), evidence: z.string().max(MAX_EVIDENCE_CHARS) }))
      .max(MAX_TAGS_PER_TEXT),
  });
  const { tags } = await chatJson(output, systemPrompt(scope), `Tag this ${subject}:\n"""\n${trimmed}\n"""`);
  const source = compact(trimmed);
  const proven = tags.filter((t) => {
    const evidence = compact(t.evidence);
    return evidence.length >= 3 && source.includes(evidence) && evidenceSupports(t.tag, t.evidence);
  });
  return [...new Set(proven.map((t) => t.tag))];
}

export class TagWeights {
  private weights = new Map<string, number>();

  add(tags: string[], weight: number) {
    for (const tag of tags) this.weights.set(tag, (this.weights.get(tag) ?? 0) + weight);
  }

  rows(): { tag: string; kind: TagKind; weight: number }[] {
    const max = Math.max(0, ...this.weights.values());
    if (max === 0) return [];
    return [...this.weights].flatMap(([tag, w]) => {
      const kind = tagKind(tag);
      return kind ? [{ tag, kind, weight: Number((w / max).toFixed(4)) }] : [];
    });
  }
}

export const CANDIDATE_PREFIX = "search_query: ";
export const STARTUP_PREFIX = "search_document: ";
