import { z } from "zod";

const blankAsUndefined = (v: unknown) => (v === "" ? undefined : v);

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  DATABASE_URL: z.url(),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  AUTH_GOOGLE_ID: z.preprocess(
    blankAsUndefined,
    z.string().trim().min(1).optional(),
  ),
  AUTH_GOOGLE_SECRET: z.preprocess(
    blankAsUndefined,
    z.string().trim().min(1).optional(),
  ),
  OLLAMA_URL: z.preprocess(
    blankAsUndefined,
    z.url().default("http://localhost:11434"),
  ),
  OLLAMA_MODEL: z.preprocess(
    blankAsUndefined,
    z.string().trim().min(1).optional(),
  ),
  OLLAMA_NUM_CTX: z.preprocess(
    blankAsUndefined,
    z.coerce.number().int().min(2048).max(131072).default(8192),
  ),
  OLLAMA_EMBED_MODEL: z.preprocess(
    blankAsUndefined,
    z.string().trim().min(1).default("nomic-embed-text"),
  ),
  EMBED_DIMENSIONS: z.preprocess(
    blankAsUndefined,
    z.coerce.number().int().positive().default(768),
  ),
  REACHER_URL: z.preprocess(
    blankAsUndefined,
    z.url().default("http://localhost:8080"),
  ),
  REACHER_FROM_EMAIL: z.preprocess(blankAsUndefined, z.email().optional()),
  REACHER_HELLO_NAME: z.preprocess(
    blankAsUndefined,
    z.string().trim().min(1).optional(),
  ),
  SMTP_SENDER: z.preprocess(
    blankAsUndefined,
    z.string().trim().min(1).default("default"),
  ),
  SMTP_INTERVAL_SECONDS: z.preprocess(
    blankAsUndefined,
    z.coerce.number().positive().default(12),
  ),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

export function env(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment variables (${problems})`);
  }
  cached = parsed.data;
  return cached;
}
