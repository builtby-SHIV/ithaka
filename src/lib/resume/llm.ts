import "server-only";
import { z } from "zod";
import { env } from "@/env";

export class LlmError extends Error {}

const TIMEOUT_MS = 120_000;

const chatResponse = z.object({ message: z.object({ content: z.string() }) });
const errorResponse = z.object({ error: z.string() });

const RULES = `Rules:
- Use only information present in the resume text. Never invent or guess.
- Use an empty string for anything that is not present.
- Copy descriptions verbatim from the resume (keep bullet points as lines starting with "- "). Do not summarise or rewrite.
- Ignore dates.`;

export async function extract<T extends z.ZodType>(schema: T, task: string, resumeText: string): Promise<z.infer<T>> {
  const { OLLAMA_URL, OLLAMA_MODEL: model } = env();
  if (!model) throw new LlmError("OLLAMA_MODEL is not set in .env.local.");

  let res: Response;
  try {
    res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        model,
        stream: false,
        format: z.toJSONSchema(schema),
        options: { temperature: 0 },
        messages: [
          { role: "system", content: `You extract structured data from resumes.\n${RULES}` },
          { role: "user", content: `${task}\n\nResume text:\n"""\n${resumeText}\n"""` },
        ],
      }),
    });
  } catch (e) {
    const timedOut = e instanceof Error && e.name === "TimeoutError";
    throw new LlmError(timedOut ? "The resume model took too long to respond." : `Can't reach Ollama at ${OLLAMA_URL}.`);
  }

  if (!res.ok) {
    const body = errorResponse.safeParse(await res.json().catch(() => null));
    throw new LlmError(`Ollama error: ${body.success ? body.data.error : res.statusText}`);
  }

  const data = chatResponse.safeParse(await res.json().catch(() => null));
  if (!data.success) throw new LlmError("Ollama returned an unexpected response.");
  let json: unknown;
  try {
    json = JSON.parse(data.data.message.content);
  } catch {
    throw new LlmError("The resume model returned invalid JSON.");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new LlmError("The resume model returned data in the wrong shape.");
  return parsed.data;
}
