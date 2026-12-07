import Link from "next/link";
import { asc, count, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { PageShell, PageTitle } from "@/components/app-header";
import { Pagination } from "@/components/pagination";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/db";
import { founders, startups } from "@/db/schema";
import { requireAccount } from "@/lib/current-user";
import { domainOf } from "@/lib/startup-links";

const PAGE_SIZE = 8;
const MAX_TAGS = 4;

const searchSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
});

export default async function StartupsPage({
  searchParams,
}: PageProps<"/startups">) {
  await requireAccount();
  const { page: requested } = searchSchema.parse(await searchParams);

  const [{ total }] = await db.select({ total: count() }).from(startups);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requested, pageCount);

  const rows = await db
    .select({
      id: startups.id,
      name: startups.name,
      description: startups.description,
      tags: startups.tags,
      website: startups.website,
      founderCount: sql<number>`count(${founders.id})::int`,
    })
    .from(startups)
    .leftJoin(founders, eq(founders.startupId, startups.id))
    .groupBy(startups.id)
    .orderBy(asc(startups.name))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  const first = (page - 1) * PAGE_SIZE + 1;
  const last = first + rows.length - 1;

  return (
    <PageShell width="max-w-4xl">
      <PageTitle
        title="Startups"
        description={
          total
            ? `Every startup Ithaka knows about. Showing ${first}–${last} of ${total}.`
            : "Every startup Ithaka knows about."
        }
      />
      {rows.length === 0 ? (
        <Card>
          <CardContent>
            <p className="text-[0.9375rem] text-ink-muted">
              No startups have been added yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {rows.map((s) => {
            const tags = s.tags ?? [];
            return (
              <li key={s.id} className="flex">
                <Link
                  href={`/startups/${s.id}`}
                  className="flex w-full rounded-[16px] transition-[scale] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99]"
                >
                  <Card className="flex w-full transition-shadow duration-150 hover:shadow-[0_0_0_1px_var(--color-line),var(--shadow-card)]">
                    <CardContent className="flex w-full flex-col gap-2.5 p-4 sm:p-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="min-w-0 truncate text-[1rem] font-medium text-ink">
                          {s.name}
                        </p>
                        <span className="shrink-0 text-[0.8125rem] text-ink-faint tabular-nums">
                          {s.founderCount}{" "}
                          {s.founderCount === 1 ? "founder" : "founders"}
                        </span>
                      </div>
                      {s.website && (
                        <p className="truncate text-[0.8125rem] text-ink-muted">
                          {domainOf(s.website)}
                        </p>
                      )}
                      <p className="line-clamp-2 text-[0.875rem] leading-relaxed text-ink-muted">
                        {s.description ?? "No description yet."}
                      </p>
                      {tags.length > 0 && (
                        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
                          {tags.slice(0, MAX_TAGS).map((t) => (
                            <Badge key={t}>{t}</Badge>
                          ))}
                          {tags.length > MAX_TAGS && (
                            <Badge>+{tags.length - MAX_TAGS}</Badge>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination
        page={page}
        pageCount={pageCount}
        href={(p) => (p === 1 ? "/startups" : `/startups?page=${p}`)}
      />
    </PageShell>
  );
}
