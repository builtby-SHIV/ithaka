import Link from "next/link";
import { AppHeader, PageShell, PageTitle } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { startups } from "@/db/schema";
import { requireAccount } from "@/lib/current-user";
import { recipientsForStartup } from "@/lib/drafting/recipients";
import { GOAL_LABELS, GOALS, GOALS_NEEDING_ROLE } from "@/lib/drafting/templates";
import { NewDraftForm } from "./new-draft-form";

const searchSchema = z.object({ startup: z.uuid().optional().catch(undefined) });

export default async function NewDraftPage({ searchParams }: PageProps<"/drafts/new">) {
  const { profile } = await requireAccount();
  if (!profile) redirect("/onboarding");

  const { startup: startupId } = searchSchema.parse(await searchParams);
  if (!startupId) notFound();
  const [startup] = await db.select().from(startups).where(eq(startups.id, startupId)).limit(1);
  if (!startup) notFound();
  const recipients = await recipientsForStartup(startup.id);

  return (
    <>
      <AppHeader>
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard">Dashboard</Link>
        </Button>
      </AppHeader>
      <PageShell width="max-w-2xl">
        <PageTitle
          title={`Draft an email to ${startup.name}`}
          description="Ithaka writes from your profile and their website. You edit and send it yourself."
        />
        <Card>
          <CardContent>
            {recipients.length === 0 ? (
              <p className="text-[0.9375rem] text-ink-muted">No founders are listed for this startup yet.</p>
            ) : (
              <NewDraftForm
                startupId={startup.id}
                recipients={recipients}
                goals={GOALS.map((g) => ({ value: g, label: GOAL_LABELS[g], needsRole: GOALS_NEEDING_ROLE.includes(g) }))}
              />
            )}
          </CardContent>
        </Card>
      </PageShell>
    </>
  );
}
