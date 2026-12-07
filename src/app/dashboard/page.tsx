import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { AppHeader, PageShell } from "@/components/app-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { db } from "@/db";
import { experiences, matches as matchTable, projects, startups, type MatchFit } from "@/db/schema";
import { requireAccount } from "@/lib/current-user";
import { logout } from "../login/actions";

const FIT_BADGE = { strong: "positive", good: "caution", weak: "neutral" } as const satisfies Record<MatchFit, string>;

function host(url: string) {
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default async function DashboardPage() {
  const { account, profile } = await requireAccount();
  if (!profile) redirect("/onboarding");

  const [exps, projs, matches] = await Promise.all([
    db.select().from(experiences).where(eq(experiences.userId, account.id)),
    db.select().from(projects).where(eq(projects.userId, account.id)),
    db
      .select({
        id: startups.id,
        name: startups.name,
        website: startups.website,
        rank: matchTable.rank,
        fit: matchTable.fit,
        shared: matchTable.shared,
        closestLabel: matchTable.closestLabel,
        reason: matchTable.reason,
      })
      .from(matchTable)
      .innerJoin(startups, eq(startups.id, matchTable.startupId))
      .where(eq(matchTable.userId, account.id))
      .orderBy(asc(matchTable.rank)),
  ]);
  const updating = !!profile.indexedAt && (!profile.matchedAt || profile.matchedAt < profile.indexedAt);
  const location = [profile.city, profile.country].filter(Boolean).join(", ");

  return (
    <>
      <AppHeader>
        <Button asChild variant="ghost" size="sm">
          <Link href="/onboarding">Edit profile</Link>
        </Button>
        <form action={logout}>
          <SubmitButton variant="ghost" size="sm">
            Log out
          </SubmitButton>
        </form>
      </AppHeader>
      <PageShell>
        <section className="flex flex-col gap-1">
          <h1 className="text-[clamp(1.5rem,4vw,1.875rem)] leading-tight font-normal tracking-[-0.015em] text-ink">
            {profile.name}
          </h1>
          <p className="text-[0.9375rem] text-pretty text-ink-muted">
            {[profile.role, location, profile.education].filter(Boolean).join(" · ")}
          </p>
        </section>

        <section aria-labelledby="matches" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="matches" className="text-[1.25rem] font-normal tracking-[-0.01em] text-ink">
              Your matches
            </h2>
            {matches.length > 0 && (
              <span className="text-[0.8125rem] text-ink-faint tabular-nums">{matches.length} startups</span>
            )}
          </div>
          {updating && matches.length > 0 && (
            <Alert variant="info">Your profile changed. These matches are being refreshed.</Alert>
          )}
          {!profile.indexedAt ? (
            <Alert variant="info">Your profile is being analysed. Matches appear here once that finishes.</Alert>
          ) : updating && matches.length === 0 ? (
            <Alert variant="info">Finding your matches. Refresh in a minute to see them.</Alert>
          ) : matches.length === 0 ? (
            <Card>
              <CardContent className="text-[0.9375rem] text-ink-muted">
                No startups have been analysed yet. Check back soon.
              </CardContent>
            </Card>
          ) : (
            <ol className="flex flex-col gap-3">
              {matches.map((m) => (
                <li key={m.id}>
                  <Card>
                    <CardContent className="flex flex-col gap-3">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-[0.875rem] text-ink-faint tabular-nums">#{m.rank}</span>
                        <h3 className="text-[1.0625rem] font-medium text-ink">{m.name}</h3>
                        <Badge variant={FIT_BADGE[m.fit]}>{m.fit} fit</Badge>
                        {m.website && (
                          <a
                            href={m.website.startsWith("http") ? m.website : `https://${m.website}`}
                            target="_blank"
                            rel="noreferrer"
                            className="ms-auto min-w-0 truncate text-[0.8125rem] text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                          >
                            {host(m.website)}
                          </a>
                        )}
                      </div>
                      {m.reason && <p className="text-[0.9375rem] leading-relaxed text-pretty text-ink-soft">{m.reason}</p>}
                      {(m.closestLabel || m.shared.length > 0) && (
                        <dl className="flex flex-col gap-1 text-[0.8125rem] text-ink-muted">
                          {m.closestLabel && (
                            <div className="flex flex-wrap gap-x-1.5">
                              <dt className="text-ink-faint">Closest to</dt>
                              <dd>{m.closestLabel}</dd>
                            </div>
                          )}
                          {m.shared.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <dt className="text-ink-faint">In common</dt>
                              {m.shared.map((t) => (
                                <dd key={t}>
                                  <Badge variant="accent">{t}</Badge>
                                </dd>
                              ))}
                            </div>
                          )}
                        </dl>
                      )}
                      <Button asChild size="sm" className="self-start">
                        <Link href={`/drafts/new?startup=${m.id}`}>Draft email</Link>
                      </Button>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="grid gap-8 md:grid-cols-2 md:gap-6">
          <ProfileList
            title="Experience"
            items={exps.map((e) => ({
              id: e.id,
              title: [e.role, e.company].filter(Boolean).join(" at ") || "Untitled role",
              meta: null,
              body: e.summary ?? e.description,
              pending: !e.summary,
            }))}
          />
          <ProfileList
            title="Projects"
            items={projs.map((p) => ({
              id: p.id,
              title: p.name ?? "Untitled project",
              meta: p.techStack,
              body: p.summary ?? p.description,
              pending: !p.summary,
            }))}
          />
        </div>
      </PageShell>
    </>
  );
}

function ProfileList({
  title,
  items,
}: {
  title: string;
  items: { id: string; title: string; meta: string | null; body: string | null; pending: boolean }[];
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="text-[1.25rem] font-normal tracking-[-0.01em] text-ink">
        {title} <span className="text-ink-faint tabular-nums">{items.length}</span>
      </h2>
      {items.length === 0 ? (
        <p className="text-[0.875rem] text-ink-muted">Nothing added yet.</p>
      ) : (
        items.map((item) => (
          <Card key={item.id}>
            <CardContent className="flex flex-col gap-1.5 p-4 sm:p-5">
              <p className="font-medium text-ink">{item.title}</p>
              {item.meta && <p className="text-[0.8125rem] text-ink-faint">{item.meta}</p>}
              {item.body && <p className="line-clamp-4 text-[0.875rem] leading-relaxed text-ink-muted">{item.body}</p>}
              {item.pending && <Badge className="self-start">Summary pending</Badge>}
            </CardContent>
          </Card>
        ))
      )}
    </section>
  );
}
