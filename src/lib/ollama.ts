import { z } from "zod";
import { env } from "@/env";

export class LlmError extends Error {}

const CHAT_TIMEOUT_MS = 180_000;
const EMBED_TIMEOUT_MS = 120_000;

const CONTEXT_WARN_RATIO = 0.9;

const chatResponse = z.object({
  message: z.object({ content: z.string() }),
  prompt_eval_count: z.number().optional(),
  eval_count: z.number().optional(),
});
const embedResponse = z.object({ embeddings: z.array(z.array(z.number())) });
const errorResponse = z.object({ error: z.string() });

async function post(path: string, body: unknown, timeoutMs: number): Promise<unknown> {
  const { OLLAMA_URL } = env();
  let res: Response;
  try {
    res = await fetch(`${OLLAMA_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify(body),
    });
  } catch (e) {
    const timedOut = e instanceof Error && e.name === "TimeoutError";
    throw new LlmError(timedOut ? "The model took too long to respond." : `Can't reach Ollama at ${OLLAMA_URL}.`);
  }
  if (!res.ok) {
    const err = errorResponse.safeParse(await res.json().catch(() => null));
    throw new LlmError(`Ollama error: ${err.success ? err.data.error : res.statusText}`);
  }
  return res.json().catch(() => null);
}

export async function chatJson<T extends z.ZodType>(
  schema: T,
  system: string,
  user: string,
  options: { temperature?: number } = {},
): Promise<z.infer<T>> {
  const { OLLAMA_MODEL: model, OLLAMA_NUM_CTX: numCtx } = env();
  if (!model) throw new LlmError("OLLAMA_MODEL is not set in .env.local.");

  const data = chatResponse.safeParse(
    await post(
      "/api/chat",
      {
        model,
        stream: false,
        think: false,
        format: z.toJSONSchema(schema),
        options: { temperature: options.temperature ?? 0, num_ctx: numCtx },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      },
      CHAT_TIMEOUT_MS,
    ),
  );
  if (!data.success) throw new LlmError("Ollama returned an unexpected response.");

  const promptTokens = data.data.prompt_eval_count ?? 0;
  const outputTokens = data.data.eval_count ?? 0;
  const used = promptTokens + outputTokens;
  const line = `[ollama] ${model}: ${promptTokens} prompt + ${outputTokens} output = ${used} of ${numCtx} tokens`;
  if (used >= numCtx * CONTEXT_WARN_RATIO) console.warn(`${line} (near the context limit, raise OLLAMA_NUM_CTX)`);
  else console.log(line);

  let json: unknown;
  try {
    json = JSON.parse(data.data.message.content);
  } catch {
    throw new LlmError("The model returned invalid JSON.");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new LlmError("The model returned data in the wrong shape.");
  return parsed.data;
}

export async function embed(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const { OLLAMA_EMBED_MODEL: model, EMBED_DIMENSIONS } = env();
  const data = embedResponse.safeParse(await post("/api/embed", { model, input: texts }, EMBED_TIMEOUT_MS));
  if (!data.success || data.data.embeddings.length !== texts.length) {
    throw new LlmError("Ollama returned an unexpected embedding response.");
  }
  if (data.data.embeddings.some((v) => v.length !== EMBED_DIMENSIONS)) {
    throw new LlmError(`Embeddings from ${model} are not ${EMBED_DIMENSIONS}-dimensional.`);
  }
  return data.data.embeddings;
}
