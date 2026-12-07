import "server-only";
import { z } from "zod";
import { GOOGLE_TIMEOUT_MS, GoogleError, type GoogleAccess } from "./oauth";

const SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

type Mailbox = { name: string | null; email: string };

function header(value: string): string {
  const clean = value.replace(/[\r\n]+/g, " ").trim();
  return /^[\x20-\x7e]*$/.test(clean)
    ? clean
    : `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

function address({ name, email }: Mailbox): string {
  const addr = email.replace(/[\r\n<>\s]/g, "");
  if (!name?.trim()) return addr;
  const display = header(name);
  return display.startsWith("=?")
    ? `${display} <${addr}>`
    : `"${display.replace(/["\\]/g, "")}" <${addr}>`;
}

export function buildMessage(
  from: Mailbox,
  to: Mailbox,
  subject: string,
  body: string,
): string {
  const text = body.replace(/\r?\n/g, "\r\n");
  const encoded = Buffer.from(text, "utf8")
    .toString("base64")
    .replace(/.{76}/g, "$&\r\n");
  return [
    `From: ${address(from)}`,
    `To: ${address(to)}`,
    `Subject: ${header(subject)}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    encoded,
  ].join("\r\n");
}

export async function sendGmail(
  access: GoogleAccess,
  message: string,
): Promise<string> {
  const res = await fetch(SEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${access.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      raw: Buffer.from(message, "utf8").toString("base64url"),
    }),
    signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
  });
  if (res.status === 403) {
    throw new GoogleError(
      "Google refused to send. Make sure the Gmail API is enabled for this project.",
    );
  }
  if (!res.ok)
    throw new GoogleError(
      "Gmail didn't accept the email. Nothing was sent. Try again in a moment.",
    );
  const parsed = z
    .object({ id: z.string() })
    .safeParse(await res.json().catch(() => null));
  return parsed.success ? parsed.data.id : "";
}
