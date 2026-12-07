import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentAccount } from "@/lib/current-user";
import {
  CALENDAR_STATE_COOKIE,
  CalendarError,
  authorizeUrl,
} from "@/lib/google-calendar";

export async function GET(req: NextRequest) {
  const current = await getCurrentAccount();
  if (!current)
    return NextResponse.redirect(new URL("/login", req.nextUrl.origin));

  const state = randomBytes(24).toString("base64url");
  const redirectUri = new URL(
    "/api/calendar/callback",
    req.nextUrl.origin,
  ).toString();
  let target: string;
  try {
    target = authorizeUrl(redirectUri, state);
  } catch (err) {
    if (!(err instanceof CalendarError)) throw err;
    return NextResponse.redirect(
      new URL("/calendar?error=config", req.nextUrl.origin),
    );
  }

  const res = NextResponse.redirect(target);
  res.cookies.set(CALENDAR_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.nextUrl.protocol === "https:",
    path: "/api/calendar",
    maxAge: 600,
  });
  return res;
}
