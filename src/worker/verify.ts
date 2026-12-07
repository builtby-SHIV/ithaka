import { and, eq, isNull, sql } from "drizzle-orm";
import { founderEmails, founders, startups, type EmailLabel } from "../db/schema";
import type { WorkerDb } from "./db";
import { acquireSmtpSlot } from "./limiter";
import { checkEmail } from "./reacher";
import { acceptsMail, candidateDomains, emailLocalParts } from "./candidates";
import { findFounderOnGithub, GithubRateLimitError } from "./github";

export class TryLaterError extends Error {}

const SETTLED: EmailLabel[] = ["valid", "invalid"];

async function saveLabel(db: WorkerDb, founderId: string, email: string, label: EmailLabel) {
  await db
    .insert(founderEmails)
    .values({ founderId, email, label })
    .onConflictDoUpdate({ target: [founderEmails.founderId, founderEmails.email], set: { label } });
}

type FounderRow = {
  founderName: string;
  githubCheckedAt: Date | null;
  startupId: string;
  name: string;
  website: string | null;
  tags: string[] | null;
  emailDomain: string | null;
  github: string | null;
};

async function lookupGithub(db: WorkerDb, founderId: string, row: FounderRow) {
  if (!row.github || row.githubCheckedAt) return;
  let match;
  try {
    match = await findFounderOnGithub(row.founderName, { github: row.github, startupName: row.name, website: row.website });
  } catch (e) {
    if (e instanceof GithubRateLimitError) throw new TryLaterError(e.message);
    throw e;
  }
  await db
    .update(founders)
    .set({ githubLogin: match?.login ?? null, githubCheckedAt: new Date() })
    .where(eq(founders.id, founderId));
  console.log(
    `${new Date().toISOString()} [github] ${row.founderName}: ${
      match
        ? `${match.login} via ${match.via}, ${match.email ? `${match.email} from ${match.emailFrom}` : "no email"}`
        : "not found"
    }`,
  );
  if (match?.email) {
    await db
      .insert(founderEmails)
      .values({ founderId, email: match.email, label: "unknown", source: "github" })
      .onConflictDoUpdate({ target: [founderEmails.founderId, founderEmails.email], set: { source: "github" } });
  }
}

export async function verifyFounder(db: WorkerDb, founderId: string, signal?: AbortSignal): Promise<string> {
  const [row] = await db
    .select({
      founderName: founders.name,
      githubCheckedAt: founders.githubCheckedAt,
      startupId: startups.id,
      name: startups.name,
      website: startups.website,
      tags: startups.tags,
      emailDomain: startups.emailDomain,
      github: startups.github,
    })
    .from(founders)
    .innerJoin(startups, eq(startups.id, founders.startupId))
    .where(eq(founders.id, founderId))
    .limit(1);
  if (!row) return "founder no longer exists";

  const before = await db
    .select({ label: founderEmails.label, email: founderEmails.email })
    .from(founderEmails)
    .where(eq(founderEmails.founderId, founderId));
  const already = before.find((e) => e.label === "valid");
  if (already) return `already verified: ${already.email}`;

  await lookupGithub(db, founderId, row);

  const existing = await db
    .select({ email: founderEmails.email, label: founderEmails.label, source: founderEmails.source })
    .from(founderEmails)
    .where(eq(founderEmails.founderId, founderId));
  const settled = new Set(existing.filter((e) => SETTLED.includes(e.label)).map((e) => e.email));

  for (const { email } of existing.filter((e) => e.source === "github" && !settled.has(e.email))) {
    await acquireSmtpSlot(db, signal);
    const result = await checkEmail(email);
    const trusted = result.label === "valid" || result.label === "unknown";
    await saveLabel(db, founderId, email, trusted ? "valid" : result.label);
    console.log(`${new Date().toISOString()} [probe] ${email} (github): ${result.label} (${result.detail})`);
    if (trusted) {
      const domain = email.split("@")[1];
      if (candidateDomains(row).includes(domain)) {
        await db
          .update(startups)
          .set({ emailDomain: domain })
          .where(and(eq(startups.id, row.startupId), isNull(startups.emailDomain)));
      }
      return `valid from github: ${email}${result.label === "unknown" ? ` (reacher: ${result.detail})` : ""}`;
    }
    if (result.label === "retry" || result.label === "blocked") {
      throw new TryLaterError(`${result.label} on ${email} (${result.detail})`);
    }
    settled.add(email);
  }

  const localParts = emailLocalParts(row.founderName);
  if (localParts.length === 0) return "no usable name";

  const domains: string[] = [];
  for (const domain of candidateDomains(row)) {
    if (await acceptsMail(domain)) domains.push(domain);
  }
  const candidates = domains.flatMap((domain) => localParts.map((local) => ({ founderId, email: `${local}@${domain}` })));
  if (candidates.length) {
    await db
      .insert(founderEmails)
      .values(candidates.map((c) => ({ ...c, label: "unknown" as const })))
      .onConflictDoNothing({ target: [founderEmails.founderId, founderEmails.email] });
  }

  for (const domain of domains) {
    for (const local of localParts) {
      const email = `${local}@${domain}`;
      if (settled.has(email)) continue;

      await acquireSmtpSlot(db, signal);
      const result = await checkEmail(email);
      await saveLabel(db, founderId, email, result.label);
      console.log(`${new Date().toISOString()} [probe] ${email}: ${result.label} (${result.detail})`);

      if (result.label === "valid") {
        await db
          .update(startups)
          .set({ emailDomain: domain })
          .where(and(eq(startups.id, row.startupId), isNull(startups.emailDomain)));
        return `valid: ${email}`;
      }
      if (result.catchAll) return `catch-all domain ${domain}, saved ${email} as unknown`;
      if (result.label === "retry" || result.label === "blocked") {
        throw new TryLaterError(`${result.label} on ${email} (${result.detail})`);
      }
    }
  }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(founderEmails)
    .where(eq(founderEmails.founderId, founderId));
  return count ? "no valid address found" : "no candidate domain accepts mail";
}
