import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { PageShell, PageTitle } from "@/components/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/db";
import { founders, startups, startupTags } from "@/db/schema";
import { requireAccount } from "@/lib/current-user";
import { domainOf, githubUrl } from "@/lib/startup-links";

const KIND_LABELS = {
  domain: "Market",
  tech: "Technology",
  work: "Kind of work",
} as const;
const KIND_ORDER = ["domain", "tech", "work"] as const;

const idSchema = z.uuid();

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function ExternalIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path
        d="M6.5 3.5h-3v9h9v-3M9.5 3.5h3v3M12.5 3.5L7 9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function StartupPage({
  params,
}: PageProps<"/startups/[id]">) {
  const { profile } = await requireAccount();
  const parsed = idSchema.safeParse((await params).id);
  if (!parsed.success) notFound();

  const [[startup], people, tagRows] = await Promise.all([
    db.select().from(startups).where(eq(startups.id, parsed.data)).limit(1),
    db
      .select()
      .from(founders)
      .where(eq(founders.startupId, parsed.data))
      .orderBy(asc(founders.name)),
    db
      .select({ tag: startupTags.tag, kind: startupTags.kind })
      .from(startupTags)
      .where(eq(startupTags.startupId, parsed.data))
      .orderBy(desc(startupTags.weight), asc(startupTags.tag)),
  ]);
  if (!startup) notFound();

  const grouped = KIND_ORDER.map((kind) => ({
    kind,
    tags: tagRows.filter((t) => t.kind === kind).map((t) => t.tag),
  })).filter((g) => g.tags.length > 0);
  const fallbackTags = startup.tags ?? [];

  return (
    <PageShell>
      <Link
        href="/startups"
        className="-mb-4 inline-flex w-fit items-center gap-1 rounded-md text-[0.875rem] text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <svg
          viewBox="0 0 16 16"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path
            d="M10 3.5L5.5 8l4.5 4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        All startups
      </Link>
      <PageTitle
        title={startup.name}
        description={
          (startup.website || startup.github) && (
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              {startup.website && (
                <a
                  href={startup.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-accent-ink underline-offset-4 hover:underline"
                >
                  {domainOf(startup.website)}
                  <ExternalIcon />
                </a>
              )}
              {startup.github && (
                <a
                  href={githubUrl(startup.github)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-accent-ink underline-offset-4 hover:underline"
                >
                  GitHub
                  <ExternalIcon />
                </a>
              )}
            </span>
          )
        }
        actions={
          profile &&
          people.length > 0 && (
            <Button asChild size="sm">
              <Link href={`/drafts/new?startup=${startup.id}`}>
                Draft email
              </Link>
            </Button>
          )
        }
      />

      <section aria-labelledby="about-heading" className="flex flex-col gap-3">
        <h2
          id="about-heading"
          className="text-[1.0625rem] font-medium text-ink"
        >
          About
        </h2>
        <Card>
          <CardContent>
            <p className="max-w-[65ch] text-[0.9375rem] leading-relaxed text-pretty text-ink-soft">
              {startup.description ??
                "Ithaka hasn't researched this startup yet."}
            </p>
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="tags-heading" className="flex flex-col gap-3">
        <h2 id="tags-heading" className="text-[1.0625rem] font-medium text-ink">
          Tags
        </h2>
        <Card>
          <CardContent className="flex flex-col gap-4">
            {fallbackTags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {fallbackTags.map((t) => (
                  <Badge key={t}>{t}</Badge>
                ))}
              </div>
            ) : (
              grouped.length === 0 && (
                <p className="text-[0.9375rem] text-ink-muted">No tags yet.</p>
              )
            )}
            {grouped.length > 0 && (
              <div
                className={
                  fallbackTags.length > 0
                    ? "flex flex-col gap-4 border-t border-line pt-4"
                    : "flex flex-col gap-4"
                }
              >
                <p className="text-[0.8125rem] text-ink-muted">
                  What Ithaka matches this startup on
                </p>
                {grouped.map((g) => (
                  <div key={g.kind} className="flex flex-col gap-2">
                    <p className="text-[0.75rem] font-medium tracking-[0.05em] text-ink-faint uppercase">
                      {KIND_LABELS[g.kind]}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {g.tags.map((t) => (
                        <Badge
                          key={t}
                          variant={g.kind === "domain" ? "accent" : "neutral"}
                        >
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section
        aria-labelledby="founders-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="founders-heading"
          className="text-[1.0625rem] font-medium text-ink"
        >
          Founders
        </h2>
        <Card>
          <CardContent className="p-0 sm:p-0">
            {people.length === 0 ? (
              <p className="p-5 text-[0.9375rem] text-ink-muted">
                No founders are listed yet.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {people.map((f) => (
                  <li
                    key={f.id}
                    className="flex items-center gap-3 px-4 py-3 sm:px-5"
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-[0.8125rem] font-medium text-accent-ink"
                    >
                      {initials(f.name)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[0.9375rem] font-medium text-ink">
                      {f.name}
                    </span>
                    {f.githubLogin && (
                      <a
                        href={githubUrl(f.githubLogin)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-md text-[0.8125rem] text-accent-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        @{f.githubLogin}
                        <ExternalIcon />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>
    </PageShell>
  );
}
