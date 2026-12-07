import { NextResponse, type NextRequest } from "next/server";
import { getCurrentAccount } from "@/lib/current-user";
import { CALENDAR_STATE_COOKIE, connectCalendar } from "@/lib/google-calendar";

export async function GET(req: NextRequest) {
  const { origin, searchParams } = req.nextUrl;
  const back = (error?: string) => {
    const res = NextResponse.redirect(
      new URL(error ? `/calendar?error=${error}` : "/calendar", origin),
    );
    res.cookies.delete({ name: CALENDAR_STATE_COOKIE, path: "/api/calendar" });
    return res;
  };

  const current = await getCurrentAccount();
  if (!current) return NextResponse.redirect(new URL("/login", origin));

  const state = searchParams.get("state");
  if (!state || state !== req.cookies.get(CALENDAR_STATE_COOKIE)?.value)
    return back("state");
  if (searchParams.get("error")) return back("denied");

  const code = searchParams.get("code");
  if (!code) return back("failed");

  const redirectUri = new URL("/api/calendar/callback", origin).toString();
  const result = await connectCalendar(
    current.account.id,
    code,
    redirectUri,
  ).catch(() => "failed" as const);
  return result === "connected" ? back() : back(result);
}
