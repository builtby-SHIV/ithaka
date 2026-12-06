import { z } from "zod";
import { env } from "../env";
import type { EmailLabel } from "../db/schema";

const smtpDetails = z.object({
  can_connect_smtp: z.boolean(),
  is_catch_all: z.boolean(),
  is_deliverable: z.boolean(),
  is_disabled: z.boolean(),
  has_full_inbox: z.boolean(),
});

const smtpError = z.object({ type: z.string(), message: z.string().optional() }).loose();

const reacherResponse = z.object({
  is_reachable: z.enum(["safe", "risky", "invalid", "unknown"]),
  smtp: z.union([smtpDetails, smtpError]),
});

export type CheckResult = { label: EmailLabel; catchAll: boolean; detail: string };

const BLOCKED = /blacklist|blocklist|blocked|spamhaus|rdns|reverse dns|policy|denied|ip.*(reject|listed)/i;

export async function checkEmail(email: string): Promise<CheckResult> {
  const { REACHER_URL, REACHER_FROM_EMAIL, REACHER_HELLO_NAME } = env();
  let res: Response;
  try {
    res = await fetch(`${REACHER_URL}/v0/check_email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(120_000),
      body: JSON.stringify({ to_email: email, from_email: REACHER_FROM_EMAIL, hello_name: REACHER_HELLO_NAME }),
    });
  } catch (e) {
    return { label: "retry", catchAll: false, detail: `reacher unreachable: ${e instanceof Error ? e.message : e}` };
  }
  if (!res.ok) return { label: "retry", catchAll: false, detail: `reacher http ${res.status}` };

  const parsed = reacherResponse.safeParse(await res.json().catch(() => null));
  if (!parsed.success) return { label: "retry", catchAll: false, detail: "unexpected reacher response" };
  const { is_reachable, smtp } = parsed.data;

  if ("is_catch_all" in smtp) {
    if (smtp.is_catch_all) return { label: "unknown", catchAll: true, detail: "catch-all domain" };
    if (is_reachable === "safe" || smtp.is_deliverable) return { label: "valid", catchAll: false, detail: is_reachable };
    if (is_reachable === "invalid" || smtp.is_disabled) return { label: "invalid", catchAll: false, detail: is_reachable };
    return { label: "unknown", catchAll: false, detail: is_reachable };
  }

  const detail = `${smtp.type}${smtp.message ? `: ${smtp.message}` : ""}`;
  if (is_reachable === "invalid") return { label: "invalid", catchAll: false, detail };
  return { label: BLOCKED.test(detail) ? "blocked" : "retry", catchAll: false, detail };
}
