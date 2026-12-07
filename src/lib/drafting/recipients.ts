import "server-only";
import { asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { founderEmails, founders } from "@/db/schema";

export type Recipient = { id: string; name: string; email: string | null; verified: boolean };

export async function recipientsForStartup(startupId: string): Promise<Recipient[]> {
  const team = await db
    .select({ id: founders.id, name: founders.name })
    .from(founders)
    .where(eq(founders.startupId, startupId))
    .orderBy(asc(founders.name));
  if (team.length === 0) return [];

  const emails = await db
    .select({ founderId: founderEmails.founderId, email: founderEmails.email, label: founderEmails.label })
    .from(founderEmails)
    .where(
      inArray(
        founderEmails.founderId,
        team.map((f) => f.id),
      ),
    )
    .orderBy(sql`case ${founderEmails.label} when 'valid' then 0 else 1 end`);

  return team.map((f) => {
    const best = emails.find((e) => e.founderId === f.id && e.label === "valid");
    return { ...f, email: best?.email ?? null, verified: Boolean(best) };
  });
}
