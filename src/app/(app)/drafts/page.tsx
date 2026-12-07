import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { PageShell, PageTitle } from "@/components/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/db";
import { emailDrafts, founders, startups } from "@/db/schema";
import { requireAccount } from "@/lib/current-user";
import { GOAL_LABELS } from "@/lib/drafting/templates";

const updated = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
});

export default async function DraftsPage() {
  const { account, profile } = await requireAccount();
  if (!profile) redirect("/onboarding");

  const drafts = await db
    .select({
      id: emailDrafts.id,
      subject: emailDrafts.subject,
      body: emailDrafts.body,
      goal: emailDrafts.goal,
      version: emailDrafts.version,
      sentAt: emailDrafts.sentAt,
      updatedAt: emailDrafts.updatedAt,
      startup: startups.name,
      founder: founders.name,
    })
    .from(emailDrafts)
    .innerJoin(startups, eq(startups.id, emailDrafts.startupId))
    .innerJoin(founders, eq(founders.id, emailDrafts.founderId))
    .where(eq(emailDrafts.userId, account.id))
    .orderBy(desc(emailDrafts.updatedAt));

  return (
    <PageShell>
      <PageTitle
        title="Drafts"
        description={
          drafts.length
            ? `${drafts.length} ${drafts.length === 1 ? "email" : "emails"} written for you`
            : undefined
        }
      />
      {drafts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3">
            <p className="text-[0.9375rem] text-ink-muted">
              No drafts yet. Open a match and choose Draft email to write your
              first one.
            </p>
            <Button asChild size="sm">
              <Link href="/dashboard">See your matches</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {drafts.map((d) => (
            <li key={d.id}>
              <Link
                href={`/drafts/${d.id}`}
                className="block rounded-[16px] transition-[scale] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99]"
              >
                <Card className="transition-shadow duration-150 hover:shadow-[0_0_0_1px_var(--color-line),var(--shadow-card)]">
                  <CardContent className="flex flex-col gap-2 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-ink-muted">
                      <span className="font-medium text-ink">{d.startup}</span>
                      <span aria-hidden="true">·</span>
                      <span>{d.founder}</span>
                      <span className="ms-auto text-ink-faint tabular-nums">
                        {updated.format(d.updatedAt)}
                      </span>
                    </div>
                    <p className="text-[1rem] font-medium text-pretty text-ink">
                      {d.subject}
                    </p>
                    <p className="line-clamp-2 text-[0.875rem] leading-relaxed text-ink-muted">
                      {d.body}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="accent">{GOAL_LABELS[d.goal]}</Badge>
                      {d.version > 1 && <Badge>Version {d.version}</Badge>}
                      {d.sentAt && <Badge variant="positive">Sent</Badge>}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
