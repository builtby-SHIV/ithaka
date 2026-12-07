import { eq } from "drizzle-orm";
import { AppHeader, PageShell, PageTitle } from "@/components/app-header";
import { db } from "@/db";
import { experiences, projects } from "@/db/schema";
import { requireAccount } from "@/lib/current-user";
import type { ProfileDraft } from "@/lib/profile";
import { Onboarding } from "./onboarding";

export default async function OnboardingPage() {
  const { account, profile } = await requireAccount();

  let saved: ProfileDraft | null = null;
  if (profile) {
    const [exps, projs] = await Promise.all([
      db.select().from(experiences).where(eq(experiences.userId, account.id)),
      db.select().from(projects).where(eq(projects.userId, account.id)),
    ]);
    const { name, email, role, city, country, education } = profile;
    saved = {
      user: { name, email, role, city, country, education },
      experiences: exps.map((e) => ({ company: e.company ?? "", role: e.role ?? "", description: e.description ?? "" })),
      projects: projs.map((p) => ({ name: p.name ?? "", techStack: p.techStack ?? "", description: p.description ?? "" })),
    };
  }

  return (
    <>
      <AppHeader href={profile ? "/dashboard" : "/onboarding"} />
      <PageShell width="max-w-2xl">
        <PageTitle
          title={saved ? "Edit your profile" : `Welcome${account.name ? `, ${account.name.split(" ")[0]}` : ""}`}
          description={
            saved
              ? "Changes here re-rank your matches."
              : "Upload your resume. You'll review everything Ithaka reads before it's saved."
          }
        />
        <Onboarding saved={saved} />
      </PageShell>
    </>
  );
}
