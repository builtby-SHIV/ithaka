import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { eq } from "drizzle-orm";
import { decodeJwt } from "jose";
import { z } from "zod";
import { db } from "@/db";
import { calendarConnections } from "@/db/schema";
import { env } from "@/env";

export const CALENDAR_SCOPE =
  "https://www.googleapis.com/auth/calendar.readonly";
export const CALENDAR_STATE_COOKIE = "ithaka-calendar-state";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const API_URL = "https://www.googleapis.com/calendar/v3";
const TIMEOUT_MS = 10_000;

export class CalendarError extends Error {}

function credentials() {
  const { AUTH_GOOGLE_ID: id, AUTH_GOOGLE_SECRET: secret } = env();
  if (!id || !secret)
    throw new CalendarError(
      "Google sign-in isn't configured, so Calendar can't connect.",
    );
  return { id, secret };
}

function key() {
  return createHash("sha256").update(`${env().AUTH_SECRET}:calendar`).digest();
}

function seal(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data]
    .map((b) => b.toString("base64url"))
    .join(".");
}

function open(sealed: string): string | null {
  try {
    const [iv, tag, data] = sealed
      .split(".")
      .map((p) => Buffer.from(p, "base64url"));
    const decipher = createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString(
      "utf8",
    );
  } catch {
    return null;
  }
}

export function authorizeUrl(redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: credentials().id,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: `openid email ${CALENDAR_SCOPE}`,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${AUTH_URL}?${params}`;
}

const tokenResponse = z.object({
  access_token: z.string(),
  refresh_token: z.string().optional(),
  scope: z.string().default(""),
  id_token: z.string().optional(),
});

async function postToken(body: Record<string, string>) {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const json: unknown = await res.json().catch(() => null);
  return { ok: res.ok, json };
}

export type ConnectResult =
  "connected" | "missing_scope" | "no_refresh_token" | "failed";

export async function connectCalendar(
  accountId: string,
  code: string,
  redirectUri: string,
): Promise<ConnectResult> {
  const { id, secret } = credentials();
  const { ok, json } = await postToken({
    code,
    client_id: id,
    client_secret: secret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });
  const parsed = tokenResponse.safeParse(json);
  if (!ok || !parsed.success) return "failed";
  const token = parsed.data;
  if (!token.scope.split(" ").includes(CALENDAR_SCOPE)) return "missing_scope";
  if (!token.refresh_token) return "no_refresh_token";

  let googleEmail: string | null = null;
  if (token.id_token) {
    const email = decodeJwt(token.id_token).email;
    googleEmail = typeof email === "string" ? email : null;
  }

  const refreshToken = seal(token.refresh_token);
  await db
    .insert(calendarConnections)
    .values({ accountId, googleEmail, refreshToken })
    .onConflictDoUpdate({
      target: calendarConnections.accountId,
      set: { googleEmail, refreshToken, createdAt: new Date() },
    });
  return "connected";
}

export async function getConnection(accountId: string) {
  const [row] = await db
    .select()
    .from(calendarConnections)
    .where(eq(calendarConnections.accountId, accountId))
    .limit(1);
  return row ?? null;
}

export async function disconnectCalendar(accountId: string) {
  const row = await getConnection(accountId);
  if (!row) return;
  const token = open(row.refreshToken);
  if (token) {
    await fetch(REVOKE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch(() => null);
  }
  await db
    .delete(calendarConnections)
    .where(eq(calendarConnections.accountId, accountId));
}

async function accessToken(
  accountId: string,
  sealed: string,
): Promise<string | null> {
  const refresh = open(sealed);
  if (refresh) {
    const { id, secret } = credentials();
    const { ok, json } = await postToken({
      refresh_token: refresh,
      client_id: id,
      client_secret: secret,
      grant_type: "refresh_token",
    });
    const parsed = tokenResponse.safeParse(json);
    if (ok && parsed.success) return parsed.data.access_token;
    const error = z.object({ error: z.string() }).safeParse(json);
    if (!(error.success && error.data.error === "invalid_grant")) {
      throw new CalendarError(
        "Google Calendar didn't respond. Try again in a moment.",
      );
    }
  }
  await db
    .delete(calendarConnections)
    .where(eq(calendarConnections.accountId, accountId));
  return null;
}

const eventTime = z.object({
  dateTime: z.string().optional(),
  date: z.string().optional(),
});

const eventSchema = z.object({
  id: z.string(),
  status: z.string().optional(),
  summary: z.string().optional(),
  location: z.string().optional(),
  htmlLink: z.string().optional(),
  hangoutLink: z.string().optional(),
  start: eventTime,
  end: eventTime,
  attendees: z
    .array(
      z.object({
        email: z.string().optional(),
        displayName: z.string().optional(),
        self: z.boolean().optional(),
        responseStatus: z.string().optional(),
      }),
    )
    .optional(),
});

export type CalendarEvent = z.infer<typeof eventSchema>;

async function api<T>(
  token: string,
  path: string,
  schema: z.ZodType<T>,
  params?: URLSearchParams,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}${params ? `?${params}` : ""}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (res.status === 403) {
    throw new CalendarError(
      "Google refused the request. Make sure the Google Calendar API is enabled for this project.",
    );
  }
  if (!res.ok)
    throw new CalendarError(
      "Google Calendar didn't respond. Try again in a moment.",
    );
  const parsed = schema.safeParse(await res.json());
  if (!parsed.success)
    throw new CalendarError("Google Calendar sent data Ithaka couldn't read.");
  return parsed.data;
}

export type CalendarSession = {
  token: string;
  timeZone: string;
  email: string | null;
};

export async function openCalendar(
  accountId: string,
): Promise<CalendarSession | null> {
  const row = await getConnection(accountId);
  if (!row) return null;
  const token = await accessToken(accountId, row.refreshToken);
  if (!token) return null;
  const { timeZone } = await api(
    token,
    "/calendars/primary",
    z.object({ timeZone: z.string().default("UTC") }),
  );
  return { token, timeZone, email: row.googleEmail };
}

export async function listEvents(
  session: CalendarSession,
  from: Date,
  to: Date,
): Promise<CalendarEvent[]> {
  const params = new URLSearchParams({
    timeMin: from.toISOString(),
    timeMax: to.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "250",
    timeZone: session.timeZone,
  });
  const { items } = await api(
    session.token,
    "/calendars/primary/events",
    z.object({ items: z.array(eventSchema).default([]) }),
    params,
  );
  return items.filter((e) => e.status !== "cancelled");
}
