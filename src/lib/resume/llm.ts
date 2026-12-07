import "server-only";
import type { z } from "zod";
import { chatJson, LlmError } from "@/lib/ollama";

export { LlmError };

const RULES = `Rules:
- Use only information present in the resume text. Never invent or guess.
- Use an empty string for anything that is not present.
- Copy descriptions verbatim from the resume (keep bullet points as lines starting with "- "). Do not summarise or rewrite.
- Ignore dates.`;

export async function extract<T extends z.ZodType>(schema: T, task: string, resumeText: string): Promise<z.infer<T>> {
  return chatJson(
    schema,
    `You extract structured data from resumes.\n${RULES}`,
    `${task}\n\nResume text:\n"""\n${resumeText}\n"""`,
  );
}
