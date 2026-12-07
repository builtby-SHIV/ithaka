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
import { googleConnections } from "@/db/schema";
import { env } from "@/env";

export const GOOGLE_SCOPES = {
  calendar: "https://www.googleapis.com/auth/calendar.readonly",
  gmail: "https://www.googleapis.com/auth/gmail.send",
} as const;

export type GoogleFeature = keyof typeof GOOGLE_SCOPES;

export const GOOGLE_STATE_COOKIE = "ithaka-google-state";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
export const GOOGLE_TIMEOUT_MS = 10_000;

export class GoogleError extends Error {}

function credentials() {
  const { AUTH_GOOGLE_ID: id, AUTH_GOOGLE_SECRET: secret } = env();
  if (!id || !secret)
    throw new GoogleError("Google sign-in isn't configured on this server.");
  return { id, secret };
}

function key() {
  return createHash("sha256").update(`${env().AUTH_SECRET}:google`).digest();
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

export function safeNext(value: unknown, fallback: string): string {
  return typeof value === "string" && /^\/(?!\/)[\w\-./?=&%]*$/.test(value)
    ? value
    : fallback;
}

export function authorizeUrl(
  feature: GoogleFeature,
  redirectUri: string,
  state: string,
): string {
  const params = new URLSearchParams({
    client_id: credentials().id,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: `openid email ${GOOGLE_SCOPES[feature]}`,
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
    signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
  });
  const json: unknown = await res.json().catch(() => null);
  return { ok: res.ok, json };
}

export type ConnectResult =
  "connected" | "missing_scope" | "no_refresh_token" | "failed";

export async function connectGoogle(
  accountId: string,
  feature: GoogleFeature,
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
  const scopes = token.scope.split(" ").filter(Boolean);
  if (!scopes.includes(GOOGLE_SCOPES[feature])) return "missing_scope";
  if (!token.refresh_token) return "no_refresh_token";

  let googleEmail: string | null = null;
  if (token.id_token) {
    const email = decodeJwt(token.id_token).email;
    googleEmail = typeof email === "string" ? email : null;
  }

  const values = {
    googleEmail,
    refreshToken: seal(token.refresh_token),
    scopes: scopes.join(" "),
  };
  await db
    .insert(googleConnections)
    .values({ accountId, ...values })
    .onConflictDoUpdate({
      target: googleConnections.accountId,
      set: { ...values, updatedAt: new Date() },
    });
  return "connected";
}

export async function getConnection(accountId: string) {
  const [row] = await db
    .select()
    .from(googleConnections)
    .where(eq(googleConnections.accountId, accountId))
    .limit(1);
  return row ?? null;
}

export function hasFeature(
  connection: { scopes: string } | null,
  feature: GoogleFeature,
): boolean {
  return Boolean(
    connection?.scopes.split(" ").includes(GOOGLE_SCOPES[feature]),
  );
}

export async function disconnectGoogle(accountId: string) {
  const row = await getConnection(accountId);
  if (!row) return;
  const token = open(row.refreshToken);
  if (token) {
    await fetch(REVOKE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token }),
      signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    }).catch(() => null);
  }
  await db
    .delete(googleConnections)
    .where(eq(googleConnections.accountId, accountId));
}

export type GoogleAccess = {
  token: string;
  email: string | null;
  scopes: string;
};

export async function googleAccess(
  accountId: string,
  feature: GoogleFeature,
): Promise<GoogleAccess | null> {
  const row = await getConnection(accountId);
  if (!row || !hasFeature(row, feature)) return null;
  const refresh = open(row.refreshToken);
  if (refresh) {
    const { id, secret } = credentials();
    const { ok, json } = await postToken({
      refresh_token: refresh,
      client_id: id,
      client_secret: secret,
      grant_type: "refresh_token",
    });
    const parsed = tokenResponse.safeParse(json);
    if (ok && parsed.success)
      return {
        token: parsed.data.access_token,
        email: row.googleEmail,
        scopes: row.scopes,
      };
    const error = z.object({ error: z.string() }).safeParse(json);
    if (!(error.success && error.data.error === "invalid_grant")) {
      throw new GoogleError("Google didn't respond. Try again in a moment.");
    }
  }
  await db
    .delete(googleConnections)
    .where(eq(googleConnections.accountId, accountId));
  return null;
}
