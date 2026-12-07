import Link from "next/link";
import { eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { PageShell, PageTitle } from "@/components/app-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { db } from "@/db";
import { founderEmails, founders, startups } from "@/db/schema";
import { requireAccount } from "@/lib/current-user";
import {
  CalendarError,
  listEvents,
  openCalendar,
  type CalendarEvent,
} from "@/lib/google-calendar";
import {
  addDays,
  dayKey,
  startOfDay,
  weekDays,
  type DayKey,
} from "@/lib/zoned-time";
import { disconnect } from "./actions";

const ERRORS: Record<string, string> = {
  config:
    "Google sign-in isn't set up on this server, so Calendar can't connect yet.",
  denied: "You didn't give Ithaka access, so nothing was connected.",
  missing_scope:
    "Google didn't share your calendar. Connect again and tick the box that lets Ithaka see your calendar.",
  no_refresh_token:
    "Google didn't give Ithaka a lasting connection. Try connecting again.",
  state: "The connection request expired. Try connecting again.",
  failed: "Google couldn't complete the connection. Try connecting again.",
};

const searchSchema = z.object({
  week: z.coerce.number().int().min(-52).max(52).catch(0),
  error: z.string().optional().catch(undefined),
});

type FounderHit = { founder: string; startup: string; startupId: string };

function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <rect x="3" y="4.25" width="14" height="12.5" rx="2" />
      <path d="M3 8.25h14M7 2.75v3M13 2.75v3" strokeLinecap="round" />
    </svg>
  );
}

function ConnectCard({ error }: { error?: string }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-4">
        <span className="grid size-10 place-items-center rounded-[12px] bg-accent-soft text-accent-ink">
          <CalendarIcon />
        </span>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-[1.0625rem] font-medium text-ink">
            Connect Google Calendar
          </h2>
          <p className="max-w-[60ch] text-[0.9375rem] leading-relaxed text-pretty text-ink-muted">
            See your week next to your outreach, and spot calls with founders
            you have written to. Ithaka only reads your calendar. It never
            creates, changes or deletes events.
          </p>
        </div>
        {error && <Alert variant="error">{error}</Alert>}
        <Button asChild>
          <a href="/api/calendar/connect">Connect Google Calendar</a>
        </Button>
      </CardContent>
    </Card>
  );
}

function eventDays(
  event: CalendarEvent,
  timeZone: string,
  first: DayKey,
  last: DayKey,
): DayKey[] {
  if (event.start.date) {
    const end = event.end.date ?? addDays(event.start.date, 1);
    const days: DayKey[] = [];
    for (
      let d = event.start.date;
      d < end && days.length < 7;
      d = addDays(d, 1)
    ) {
      if (d >= first && d <= last) days.push(d);
    }
    return days;
  }
  if (!event.start.dateTime) return [];
  const key = dayKey(new Date(event.start.dateTime), timeZone);
  return [key < first ? first : key];
}

async function foundersByEmail(
  events: CalendarEvent[],
): Promise<Map<string, FounderHit>> {
  const emails = [
    ...new Set(
      events
        .flatMap((e) => e.attendees ?? [])
        .flatMap((a) => (a.email && !a.self ? [a.email.toLowerCase()] : [])),
    ),
  ];
  if (emails.length === 0) return new Map();
  const rows = await db
    .select({
      email: sql<string>`lower(${founderEmails.email})`,
      founder: founders.name,
      startup: startups.name,
      startupId: startups.id,
    })
    .from(founderEmails)
    .innerJoin(founders, eq(founders.id, founderEmails.founderId))
    .innerJoin(startups, eq(startups.id, founders.startupId))
    .where(inArray(sql`lower(${founderEmails.email})`, emails));
  return new Map(rows.map((r) => [r.email, r]));
}

export default async function CalendarPage({
  searchParams,
}: PageProps<"/calendar">) {
  const { account } = await requireAccount();
  const { week, error } = searchSchema.parse(await searchParams);
  const errorMessage = error ? (ERRORS[error] ?? ERRORS.failed) : undefined;

  let session: Awaited<ReturnType<typeof openCalendar>> = null;
  let loadError: string | null = null;
  let events: CalendarEvent[] = [];
  let days: DayKey[] = [];
  let today: DayKey = "";
  let founderHits = new Map<string, FounderHit>();

  try {
    session = await openCalendar(account.id);
    if (session) {
      today = dayKey(new Date(), session.timeZone);
      days = weekDays(today, week);
      events = await listEvents(
        session,
        startOfDay(days[0], session.timeZone),
        startOfDay(addDays(days[6], 1), session.timeZone),
      );
      founderHits = await foundersByEmail(events);
    }
  } catch (err) {
    if (!(err instanceof CalendarError)) throw err;
    loadError = err.message;
  }

  if (!session && !loadError) {
    return (
      <PageShell>
        <PageTitle
          title="Calendar"
          description="Your meetings from Google Calendar."
        />
        <ConnectCard error={errorMessage} />
      </PageShell>
    );
  }

  const disconnectForm = (
    <form action={disconnect}>
      <SubmitButton variant="ghost" size="sm">
        Disconnect
      </SubmitButton>
    </form>
  );

  if (!session) {
    return (
      <PageShell>
        <PageTitle title="Calendar" actions={disconnectForm} />
        <Alert variant="error">
          {loadError}{" "}
          <Link
            href={`/calendar${week ? `?week=${week}` : ""}`}
            className="font-medium underline underline-offset-4"
          >
            Try again
          </Link>
        </Alert>
      </PageShell>
    );
  }

  const tz = session.timeZone;
  const time = new Intl.DateTimeFormat("en", {
    timeZone: tz,
    hour: "numeric",
    minute: "2-digit",
  });
  const dayLabel = new Intl.DateTimeFormat("en", {
    timeZone: "UTC",
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  const range = new Intl.DateTimeFormat("en", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).formatRange(
    new Date(`${days[0]}T12:00:00Z`),
    new Date(`${days[6]}T12:00:00Z`),
  );

  const byDay = new Map<DayKey, CalendarEvent[]>(days.map((d) => [d, []]));
  for (const event of events) {
    for (const d of eventDays(event, tz, days[0], days[6]))
      byDay.get(d)?.push(event);
  }
  for (const list of byDay.values())
    list.sort(
      (a, b) => Number(Boolean(b.start.date)) - Number(Boolean(a.start.date)),
    );

  const weekHref = (w: number) =>
    w === 0 ? "/calendar" : `/calendar?week=${w}`;
  const count = events.length;

  return (
    <PageShell>
      <PageTitle
        title="Calendar"
        description={
          <>
            {range} · {count} {count === 1 ? "event" : "events"}
            {session.email && (
              <span className="block text-[0.8125rem] text-ink-faint">
                {session.email}
              </span>
            )}
          </>
        }
        actions={disconnectForm}
      />

      <nav aria-label="Week" className="-mt-2 flex items-center gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href={weekHref(week - 1)} aria-label="Previous week">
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
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link
            href={weekHref(0)}
            aria-current={week === 0 ? "date" : undefined}
          >
            This week
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={weekHref(week + 1)} aria-label="Next week">
            <svg
              viewBox="0 0 16 16"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path
                d="M6 3.5L10.5 8 6 12.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        </Button>
      </nav>

      <ol className="flex flex-col gap-5">
        {days.map((d) => {
          const list = byDay.get(d) ?? [];
          const isToday = d === today;
          return (
            <li key={d} className="flex flex-col gap-2">
              <h2 className="flex items-center gap-2 text-[0.9375rem] font-medium text-ink">
                {dayLabel.format(new Date(`${d}T12:00:00Z`))}
                {isToday && <Badge variant="accent">Today</Badge>}
              </h2>
              {list.length === 0 ? (
                <p className="text-[0.875rem] text-ink-faint">
                  Nothing scheduled
                </p>
              ) : (
                <Card>
                  <CardContent className="p-0 sm:p-0">
                    <ul className="divide-y divide-line">
                      {list.map((e) => {
                        const declined = e.attendees?.some(
                          (a) => a.self && a.responseStatus === "declined",
                        );
                        const others = (e.attendees ?? []).filter(
                          (a) => !a.self,
                        );
                        const hits = others.flatMap((a) => {
                          const hit = a.email
                            ? founderHits.get(a.email.toLowerCase())
                            : undefined;
                          return hit ? [hit] : [];
                        });
                        const when = e.start.date
                          ? "All day"
                          : e.start.dateTime && e.end.dateTime
                            ? time.formatRange(
                                new Date(e.start.dateTime),
                                new Date(e.end.dateTime),
                              )
                            : "";
                        const title = e.summary?.trim() || "(No title)";
                        return (
                          <li
                            key={`${e.id}-${d}`}
                            className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:gap-4 sm:px-5"
                          >
                            <span className="shrink-0 text-[0.8125rem] text-ink-muted tabular-nums sm:w-36 sm:pt-0.5">
                              {when}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                {e.htmlLink ? (
                                  <a
                                    href={e.htmlLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`min-w-0 text-[0.9375rem] font-medium break-words underline-offset-4 hover:underline ${declined ? "text-ink-faint line-through" : "text-ink"}`}
                                  >
                                    {title}
                                  </a>
                                ) : (
                                  <span className="text-[0.9375rem] font-medium break-words text-ink">
                                    {title}
                                  </span>
                                )}
                                {declined && (
                                  <span className="text-[0.8125rem] text-ink-faint">
                                    Declined
                                  </span>
                                )}
                              </div>
                              {(e.location || others.length > 0) && (
                                <p className="text-[0.8125rem] break-words text-ink-muted">
                                  {[
                                    e.location,
                                    others.length > 0 &&
                                      `${others.length} ${others.length === 1 ? "guest" : "guests"}`,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </p>
                              )}
                              {(hits.length > 0 || e.hangoutLink) && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                  {hits.map((h) => (
                                    <Link
                                      key={`${h.startupId}-${h.founder}`}
                                      href={`/startups/${h.startupId}`}
                                      className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                                    >
                                      <Badge variant="positive">
                                        {h.founder} · {h.startup}
                                      </Badge>
                                    </Link>
                                  ))}
                                  {e.hangoutLink && !declined && (
                                    <Button
                                      asChild
                                      variant="outline"
                                      size="sm"
                                      className="h-7 px-2.5 text-[0.8125rem]"
                                    >
                                      <a
                                        href={e.hangoutLink}
                                        target="_blank"
                                        rel="noreferrer"
                                      >
                                        Join Meet
                                      </a>
                                    </Button>
                                  )}
                                </div>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </li>
          );
        })}
      </ol>
    </PageShell>
  );
}
