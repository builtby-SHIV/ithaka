import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAccount } from "@/lib/current-user";
import { LlmError, parseResume } from "@/lib/resume";

const MAX_BYTES = 5 * 1024 * 1024;

const uploadSchema = z.object({
  file: z
    .instanceof(File, { message: "No file uploaded" })
    .refine((f) => f.size > 0, "No file uploaded")
    .refine((f) => f.size <= MAX_BYTES, "File must be under 5 MB"),
});

export async function POST(req: Request) {
  const current = await getCurrentAccount();
  if (!current) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const upload = uploadSchema.safeParse(form ? Object.fromEntries(form) : {});
  if (!upload.success) return NextResponse.json({ error: upload.error.issues[0].message }, { status: 400 });
  const { file } = upload.data;

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") {
    return NextResponse.json({ error: "That file is not a PDF" }, { status: 400 });
  }

  try {
    const result = await parseResume(bytes, { name: current.account.name, email: current.account.email });
    if (!result.hasText) {
      return NextResponse.json(
        { error: "No text found in this PDF. It may be a scanned image. Please upload a text-based PDF." },
        { status: 422 },
      );
    }
    return NextResponse.json({ draft: result.draft });
  } catch (e) {
    if (e instanceof LlmError) {
      console.error("Resume LLM extraction failed:", e.message);
      return NextResponse.json({ error: `Couldn't read your resume right now. ${e.message}` }, { status: 503 });
    }
    console.error("PDF parse failed", e);
    return NextResponse.json({ error: "Could not read this PDF. Is it password-protected or corrupted?" }, { status: 422 });
  }
}
