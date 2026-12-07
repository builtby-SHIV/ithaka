import { z } from "zod";
import type { ChunkKind, MatchFit } from "../../db/schema";
import { chatJson } from "../ollama";

const MAX_ITEM_CHARS = 900;
const MAX_DESCRIPTION_CHARS = 1200;
const BANNED = /\b(align(s|ed)?|directly|perfect(ly)?|seamless(ly)?|passion(ate)?|leverag(e|es|ing))\b/i;

const reasonOut = z.object({ reason: z.string().trim().min(10).max(400) });

const SYSTEM = `You tell a job-seeker in two short sentences why a startup was matched to them.
Sentence 1: what the startup builds, in at most 12 words, using only its description.
Sentence 2: name ONE of the job-seeker's items below by its name and say which specific technical problem it shares with the startup.

Rules:
- Pick the item whose work is genuinely closest to what the startup builds, not just the first one.
- The shared problem must be something both texts actually describe (for example "storage engines", "realtime sync between clients", "running jobs from a queue"). Never stretch a link between unrelated things.
- Calibrate to the fit you are given. strong: state the link confidently. good: state it plainly. weak: say the overlap is narrow, e.g. "The overlap is limited to ...".
- Use only facts written in the input. Never invent technologies, customers or numbers.
- Write to them as "you". Call a project "your project <name>" and a job "your role at <company>".
- Never use these words: aligns, directly, perfect, seamless, passion, leverage.
- No flattery, no markdown, under 45 words in total.
Return JSON: {"reason": "..."}`;

export function closestLabel(kind: ChunkKind, text: string): string {
  const head = text.split(". ")[0].trim();
  if (kind === "project") return `your project ${head.replace(/^Project:\s*/, "")}`;
  if (kind === "experience") return `your work as ${head}`;
  return "your overall profile";
}

export type ReasonInput = {
  startupName: string;
  description: string | null;
  tags: string[];
  fit: MatchFit;
  closest: { kind: ChunkKind; text: string }[];
  shared: string[];
};

function buildPrompt(input: ReasonInput): string {
  return [
    `Startup: ${input.startupName}`,
    `What they do: ${(input.description ?? "").slice(0, MAX_DESCRIPTION_CHARS) || "unknown"}`,
    input.tags.length ? `Their tags: ${input.tags.join(", ")}` : null,
    `Fit: ${input.fit}`,
    input.shared.length ? `Topics both mention: ${input.shared.join(", ")}` : null,
    "The job-seeker's items closest to this startup:",
    ...input.closest.map((c, i) => `${i + 1}. (${c.kind}) ${c.text.slice(0, MAX_ITEM_CHARS)}`),
  ]
    .filter(Boolean)
    .join("\n");
}

export async function matchReason(input: ReasonInput): Promise<string> {
  const prompt = buildPrompt(input);
  let { reason } = await chatJson(reasonOut, SYSTEM, prompt, { temperature: 0.3 });
  if (BANNED.test(reason)) {
    ({ reason } = await chatJson(
      reasonOut,
      SYSTEM,
      `${prompt}\n\nYour previous answer used a banned word. Rewrite it without: aligns, directly, perfect, seamless, passion, leverage.\nPrevious answer: ${reason}`,
      { temperature: 0.3 },
    ));
  }
  return reason.replace(/\s+/g, " ");
}
