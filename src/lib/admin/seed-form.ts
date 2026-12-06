import { z } from "zod";

export const MAX_SEED_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_SEED_TEXT_CHARS = 1024 * 1024;

export const seedFormSchema = z.object({
  file: z
    .instanceof(File)
    .refine((f) => f.size <= MAX_SEED_FILE_BYTES, "File must be under 2 MB.")
    .optional(),
  text: z.string().max(MAX_SEED_TEXT_CHARS, "Pasted text must be under 1 MB. Upload a file instead.").default(""),
});
