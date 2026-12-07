import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentAccount } from "@/lib/current-user";
import {
  GOOGLE_STATE_COOKIE,
  connectGoogle,
  safeNext,
} from "@/lib/google/oauth";

const cookieSchema = z.object({
  state: z.string().min(16),
  feature: z.enum(["calendar", "gmail"]),
  next: z.string(),
});

function readCookie(value: string | undefined) {
  if (!value) return null;
  try {
    const parsed = cookieSchema.safeParse(
      JSON.parse(Buffer.from(value, "base64url").toString("utf8")),
    );
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const { origin, searchParams } = req.nextUrl;
  const saved = readCookie(req.cookies.get(GOOGLE_STATE_COOKIE)?.value);
  const next = safeNext(saved?.next, "/calendar");

  const back = (error?: string) => {
    const url = new URL(next, origin);
    if (error) url.searchParams.set("google_error", error);
    const res = NextResponse.redirect(url);
    res.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/google" });
    return res;
  };

  const current = await getCurrentAccount();
  if (!current) return NextResponse.redirect(new URL("/login", origin));

  const state = searchParams.get("state");
  if (!saved || !state || state !== saved.state) return back("state");
  if (searchParams.get("error")) return back("denied");

  const code = searchParams.get("code");
  if (!code) return back("failed");

  const redirectUri = new URL("/api/google/callback", origin).toString();
  const result = await connectGoogle(
    current.account.id,
    saved.feature,
    code,
    redirectUri,
  ).catch(() => "failed" as const);
  return result === "connected" ? back() : back(result);
}
