import { NextResponse } from "next/server";
import { getCurrentAccount } from "@/lib/current-user";
import { LlmError, parseResume } from "@/lib/resume";

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const current = await getCurrentAccount();
  if (!current) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "File must be under 5 MB" }, { status: 400 });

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
