import Link from "next/link";
import { PageShell } from "@/components/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { emailDrafts, startups } from "@/db/schema";
import { requireAccount } from "@/lib/current-user";
import { recipientsForStartup } from "@/lib/drafting/recipients";
import { GOAL_LABELS } from "@/lib/drafting/templates";
import { googleErrorMessage } from "@/lib/google/errors";
import { getConnection, hasFeature } from "@/lib/google/oauth";
import { DraftEditor, type SendInfo } from "./draft-editor";

const paramsSchema = z.object({ id: z.uuid().catch("") });
const searchSchema = z.object({
  google_error: z.string().optional().catch(undefined),
});

export default async function DraftPage({
  params,
  searchParams,
}: PageProps<"/drafts/[id]">) {
  const { account, profile } = await requireAccount();
  if (!profile) redirect("/onboarding");

  const { id } = paramsSchema.parse(await params);
  if (!id) notFound();
  const [draft] = await db
    .select()
    .from(emailDrafts)
    .where(and(eq(emailDrafts.id, id), eq(emailDrafts.userId, account.id)))
    .limit(1);
  if (!draft) notFound();

  const [[startup], recipients, connection, { google_error }] =
    await Promise.all([
      db
        .select({ id: startups.id, name: startups.name })
        .from(startups)
        .where(eq(startups.id, draft.startupId))
        .limit(1),
      recipientsForStartup(draft.startupId),
      getConnection(account.id),
      searchParams.then((p) => searchSchema.parse(p)),
    ]);
  const to = recipients.find((r) => r.id === draft.founderId);

  const send: SendInfo = draft.sentAt
    ? {
        kind: "sent",
        sentAt: draft.sentAt.toISOString(),
        to: draft.sentTo ?? "",
        from: draft.sentFrom ?? "",
      }
    : !to?.email
      ? { kind: "no_email" }
      : hasFeature(connection, "gmail") && connection?.googleEmail
        ? {
            kind: "ready",
            from: connection.googleEmail,
            to: { name: to.name, email: to.email },
          }
        : {
            kind: "connect",
            href: `/api/google/connect?feature=gmail&next=/drafts/${draft.id}`,
            error: googleErrorMessage(google_error, "gmail"),
          };

  return (
    <PageShell width="max-w-2xl">
      <header className="flex flex-col gap-2">
        <h1 className="text-[clamp(1.5rem,4vw,1.875rem)] leading-tight font-normal tracking-[-0.015em] text-balance text-ink">
          Email to {startup?.name}
        </h1>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="accent">{GOAL_LABELS[draft.goal]}</Badge>
          {draft.role && <Badge>{draft.role}</Badge>}
          <Badge>Version {draft.version}</Badge>
          {draft.sentAt && <Badge variant="positive">Sent</Badge>}
        </div>
        <p className="text-[0.9375rem] break-words text-ink-muted">
          To <span className="text-ink">{to?.name ?? "Unknown founder"}</span>{" "}
          {to?.email ? (
            <span>&lt;{to.email}&gt;</span>
          ) : (
            <Badge variant="caution">No verified email yet</Badge>
          )}
        </p>
      </header>
      <DraftEditor
        key={`${draft.id}-${draft.version}-${draft.sentAt?.getTime() ?? 0}`}
        id={draft.id}
        subject={draft.subject}
        body={draft.body}
        send={send}
      />
      <Button asChild variant="link" className="self-start">
        <Link href={`/drafts/new?startup=${draft.startupId}`}>
          Start a new draft for {startup?.name}
        </Link>
      </Button>
    </PageShell>
  );
}
