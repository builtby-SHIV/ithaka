import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { candidateTags, experiences, founders, projects, startupTags, startups, users } from "@/db/schema";
import { chatJson } from "@/lib/ollama";
import { buildSystemPrompt, buildUserPrompt, type DraftContext } from "./prompt";
import type { Goal } from "./templates";

const draftOutput = z.object({
  subject: z.string().trim().min(1).max(150),
  body: z.string().trim().min(20).max(4000),
});

export type GeneratedDraft = z.infer<typeof draftOutput>;

export class DraftInputError extends Error {}

type Request = {
  userId: string;
  startupId: string;
  founderId: string;
  goal: Goal;
  role: string | null;
  instruction: string | null;
  original: GeneratedDraft | null;
  previous: GeneratedDraft | null;
};

function tidy(draft: GeneratedDraft): GeneratedDraft {
  const body = draft.body.replace(/^\s*subject:.*\n+/i, "").trim();
  return { subject: draft.subject.replace(/^subject:\s*/i, "").trim(), body };
}

export async function generateDraft(req: Request, temperature: number): Promise<GeneratedDraft> {
  const [[user], [startup], [founder], exps, projs] = await Promise.all([
    db.select().from(users).where(eq(users.id, req.userId)).limit(1),
    db.select().from(startups).where(eq(startups.id, req.startupId)).limit(1),
    db
      .select()
      .from(founders)
      .where(and(eq(founders.id, req.founderId), eq(founders.startupId, req.startupId)))
      .limit(1),
    db.select().from(experiences).where(eq(experiences.userId, req.userId)),
    db.select().from(projects).where(eq(projects.userId, req.userId)),
  ]);
  if (!user) throw new DraftInputError("Finish your profile before drafting emails.");
  if (!startup) throw new DraftInputError("That startup no longer exists.");
  if (!founder) throw new DraftInputError("That founder doesn't belong to this startup.");

  const mine = await db.select({ tag: candidateTags.tag }).from(candidateTags).where(eq(candidateTags.userId, req.userId));
  const overlap = mine.length
    ? (
        await db
          .select({ tag: startupTags.tag })
          .from(startupTags)
          .where(
            and(
              eq(startupTags.startupId, req.startupId),
              inArray(
                startupTags.tag,
                mine.map((m) => m.tag),
              ),
            ),
          )
      ).map((t) => t.tag)
    : [];

  const ctx: DraftContext = {
    goal: req.goal,
    role: req.role,
    instruction: req.instruction,
    candidate: {
      name: user.name,
      headline: user.role,
      city: user.city,
      country: user.country,
      education: user.education,
      experiences: exps,
      projects: projs,
    },
    startup: { name: startup.name, website: startup.website, description: startup.description, tags: startup.tags },
    founderName: founder.name,
    overlap,
    original: req.original,
    previous: req.previous,
  };

  const draft = await chatJson(draftOutput, buildSystemPrompt(req.goal), buildUserPrompt(ctx), { temperature });
  return tidy(draft);
}
