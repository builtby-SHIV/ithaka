import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentAccount } from "@/lib/current-user";
import {
  GOOGLE_STATE_COOKIE,
  GoogleError,
  authorizeUrl,
  safeNext,
} from "@/lib/google/oauth";

const featureSchema = z.enum(["calendar", "gmail"]).catch("calendar");

export async function GET(req: NextRequest) {
  const { origin, searchParams } = req.nextUrl;
  const current = await getCurrentAccount();
  if (!current) return NextResponse.redirect(new URL("/login", origin));

  const feature = featureSchema.parse(searchParams.get("feature"));
  const next = safeNext(
    searchParams.get("next"),
    feature === "gmail" ? "/drafts" : "/calendar",
  );
  const state = randomBytes(24).toString("base64url");
  const redirectUri = new URL("/api/google/callback", origin).toString();

  let target: string;
  try {
    target = authorizeUrl(feature, redirectUri, state);
  } catch (err) {
    if (!(err instanceof GoogleError)) throw err;
    const back = new URL(next, origin);
    back.searchParams.set("google_error", "config");
    return NextResponse.redirect(back);
  }

  const res = NextResponse.redirect(target);
  res.cookies.set(
    GOOGLE_STATE_COOKIE,
    Buffer.from(JSON.stringify({ state, feature, next })).toString("base64url"),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: req.nextUrl.protocol === "https:",
      path: "/api/google",
      maxAge: 600,
    },
  );
  return res;
}
