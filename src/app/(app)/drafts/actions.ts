"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, desc, eq, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { emailDrafts } from "@/db/schema";
import { env } from "@/env";
import { getCurrentAccount } from "@/lib/current-user";
import { DraftInputError, generateDraft } from "@/lib/drafting/generate";
import { hasPlaceholder } from "@/lib/drafting/placeholder";
import { recipientsForStartup } from "@/lib/drafting/recipients";
import { GOALS, GOALS_NEEDING_ROLE } from "@/lib/drafting/templates";
import { buildMessage, sendGmail } from "@/lib/google/gmail";
import { GoogleError, googleAccess } from "@/lib/google/oauth";
import { LlmError } from "@/lib/ollama";

const FIRST_DRAFT_TEMPERATURE = 0.4;
const REGENERATE_TEMPERATURE = 0.9;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .transform((v) => v || null)
    .catch(null);

const createSchema = z
  .object({
    startupId: z.uuid("Pick a startup"),
    founderId: z.uuid("Pick a founder"),
    goal: z.enum(GOALS, "Pick what the email is for"),
    role: optionalText(120),
    instruction: optionalText(500),
  })
  .refine((v) => !GOALS_NEEDING_ROLE.includes(v.goal) || v.role, {
    message: "Enter the role you're interested in",
    path: ["role"],
  });

const saveSchema = z.object({
  id: z.uuid(),
  subject: z.string().trim().min(1, "Subject can't be empty").max(150),
  body: z.string().trim().min(1, "Body can't be empty").max(5000),
});

const regenerateSchema = z.object({
  id: z.uuid(),
  instruction: optionalText(500),
});

export type DraftFormState = { error?: string; saved?: boolean } | undefined;

export type SendState = { error?: string; sent?: boolean } | undefined;

function failure(e: unknown): DraftFormState {
  if (e instanceof DraftInputError) return { error: e.message };
  if (e instanceof LlmError)
    return { error: `Couldn't write the email right now. ${e.message}` };
  throw e;
}

async function currentUserId() {
  const current = await getCurrentAccount();
  return current?.profile ? current.account.id : null;
}

export async function createDraft(
  _: DraftFormState,
  formData: FormData,
): Promise<DraftFormState> {
  const userId = await currentUserId();
  if (!userId)
    return {
      error:
        "Your session expired or your profile isn't finished. Log in again.",
    };

  const parsed = createSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const input = parsed.data;

  let original = null;
  if (input.goal === "follow_up") {
    const [earlier] = await db
      .select({ subject: emailDrafts.subject, body: emailDrafts.body })
      .from(emailDrafts)
      .where(
        and(
          eq(emailDrafts.userId, userId),
          eq(emailDrafts.founderId, input.founderId),
          ne(emailDrafts.goal, "follow_up"),
        ),
      )
      .orderBy(desc(emailDrafts.updatedAt))
      .limit(1);
    if (!earlier)
      return {
        error:
          "Write a first email to this founder before drafting a follow up.",
      };
    original = earlier;
  }

  let id: string;
  try {
    const draft = await generateDraft(
      { userId, ...input, original, previous: null },
      FIRST_DRAFT_TEMPERATURE,
    );
    const [row] = await db
      .insert(emailDrafts)
      .values({
        userId,
        ...input,
        ...draft,
        model: env().OLLAMA_MODEL ?? "unknown",
      })
      .returning({ id: emailDrafts.id });
    id = row.id;
  } catch (e) {
    return failure(e);
  }
  redirect(`/drafts/${id}`);
}

export async function saveDraft(
  _: DraftFormState,
  formData: FormData,
): Promise<DraftFormState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Your session expired. Log in again." };
  const parsed = saveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, subject, body } = parsed.data;

  const updated = await db
    .update(emailDrafts)
    .set({ subject, body, updatedAt: new Date() })
    .where(
      and(
        eq(emailDrafts.id, id),
        eq(emailDrafts.userId, userId),
        isNull(emailDrafts.sentAt),
      ),
    )
    .returning({ id: emailDrafts.id });
  if (!updated.length)
    return { error: "Draft not found, or it was already sent." };
  revalidatePath(`/drafts/${id}`);
  return { saved: true };
}

export async function regenerateDraft(
  _: DraftFormState,
  formData: FormData,
): Promise<DraftFormState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Your session expired. Log in again." };
  const parsed = regenerateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, instruction } = parsed.data;

  const [draft] = await db
    .select()
    .from(emailDrafts)
    .where(and(eq(emailDrafts.id, id), eq(emailDrafts.userId, userId)))
    .limit(1);
  if (!draft) return { error: "Draft not found." };
  if (draft.sentAt)
    return { error: "This email was already sent. Start a new draft instead." };

  let original = null;
  if (draft.goal === "follow_up") {
    const [earlier] = await db
      .select({ subject: emailDrafts.subject, body: emailDrafts.body })
      .from(emailDrafts)
      .where(
        and(
          eq(emailDrafts.userId, userId),
          eq(emailDrafts.founderId, draft.founderId),
          ne(emailDrafts.goal, "follow_up"),
        ),
      )
      .orderBy(desc(emailDrafts.updatedAt))
      .limit(1);
    original = earlier ?? null;
  }

  try {
    const next = await generateDraft(
      {
        userId,
        startupId: draft.startupId,
        founderId: draft.founderId,
        goal: draft.goal,
        role: draft.role,
        instruction,
        original,
        previous: { subject: draft.subject, body: draft.body },
      },
      REGENERATE_TEMPERATURE,
    );
    await db
      .update(emailDrafts)
      .set({
        ...next,
        instruction,
        version: draft.version + 1,
        updatedAt: new Date(),
      })
      .where(eq(emailDrafts.id, id));
  } catch (e) {
    return failure(e);
  }
  revalidatePath(`/drafts/${id}`);
  return undefined;
}

export async function sendDraft(
  _: SendState,
  formData: FormData,
): Promise<SendState> {
  const current = await getCurrentAccount();
  if (!current?.profile)
    return { error: "Your session expired. Log in again." };
  const { account } = current;

  const parsed = saveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, subject, body } = parsed.data;
  if (hasPlaceholder(subject) || hasPlaceholder(body)) {
    return { error: "Fill in the [placeholder] before sending." };
  }

  const [draft] = await db
    .select()
    .from(emailDrafts)
    .where(and(eq(emailDrafts.id, id), eq(emailDrafts.userId, account.id)))
    .limit(1);
  if (!draft) return { error: "Draft not found." };
  if (draft.sentAt) return { error: "This email was already sent." };

  const recipient = (await recipientsForStartup(draft.startupId)).find(
    (r) => r.id === draft.founderId,
  );
  if (!recipient?.email)
    return {
      error: "This founder has no verified email yet, so Ithaka can't send it.",
    };

  let access;
  try {
    access = await googleAccess(account.id, "gmail");
  } catch (e) {
    if (e instanceof GoogleError) return { error: e.message };
    throw e;
  }
  if (!access?.email) return { error: "Connect Gmail before sending." };

  const claimed = await db
    .update(emailDrafts)
    .set({
      subject,
      body,
      sentAt: new Date(),
      sentTo: recipient.email,
      sentFrom: access.email,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(emailDrafts.id, id),
        eq(emailDrafts.userId, account.id),
        isNull(emailDrafts.sentAt),
      ),
    )
    .returning({ id: emailDrafts.id });
  if (!claimed.length) return { error: "This email was already sent." };

  const release = () =>
    db
      .update(emailDrafts)
      .set({ sentAt: null, sentTo: null, sentFrom: null })
      .where(eq(emailDrafts.id, id));

  try {
    const message = buildMessage(
      { name: account.name ?? current.profile.name, email: access.email },
      { name: recipient.name, email: recipient.email },
      subject,
      body,
    );
    const messageId = await sendGmail(access, message);
    await db
      .update(emailDrafts)
      .set({ gmailMessageId: messageId || null })
      .where(eq(emailDrafts.id, id));
  } catch (e) {
    await release();
    if (e instanceof GoogleError) return { error: e.message };
    return {
      error:
        "Ithaka couldn't confirm the email went out. Check your Gmail Sent folder before trying again.",
    };
  }

  revalidatePath(`/drafts/${id}`);
  revalidatePath("/drafts");
  return { sent: true };
}
