"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { experiences, projects, users } from "@/db/schema";
import { getCurrentAccount } from "@/lib/current-user";
import { profileSchema } from "@/lib/profile";
import { getBoss } from "@/lib/queue/server";
import { INDEX_CANDIDATE, type IndexCandidateJob } from "@/lib/queue/boss";

export async function saveProfile(input: unknown): Promise<{ error: string } | undefined> {
  const current = await getCurrentAccount();
  if (!current) return { error: "Your session expired. Please log in again." };

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { user, experiences: exps, projects: projs } = parsed.data;
  const userId = current.account.id;

  const orNull = (s: string) => s || null;
  const expRows = exps
    .filter((e) => e.company || e.role || e.description)
    .map((e) => ({ userId, company: orNull(e.company), role: orNull(e.role), description: orNull(e.description) }));
  const projRows = projs
    .filter((p) => p.name || p.techStack || p.description)
    .map((p) => ({ userId, name: orNull(p.name), techStack: orNull(p.techStack), description: orNull(p.description) }));

  await db.transaction(async (tx) => {
    await tx
      .insert(users)
      .values({ id: userId, ...user })
      .onConflictDoUpdate({ target: users.id, set: { ...user, indexedAt: null, updatedAt: new Date() } });
    await tx.delete(experiences).where(eq(experiences.userId, userId));
    await tx.delete(projects).where(eq(projects.userId, userId));
    if (expRows.length) await tx.insert(experiences).values(expRows);
    if (projRows.length) await tx.insert(projects).values(projRows);
  });

  try {
    const boss = await getBoss();
    await boss.send(INDEX_CANDIDATE, { userId } satisfies IndexCandidateJob, { singletonKey: userId });
  } catch (e) {
    console.error("Could not queue profile indexing:", e);
  }

  redirect("/dashboard");
}
