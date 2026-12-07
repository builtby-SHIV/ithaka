import "server-only";
import { z } from "zod";
import { GOOGLE_TIMEOUT_MS, GoogleError, googleAccess } from "./oauth";

const API_URL = "https://www.googleapis.com/calendar/v3";

const eventTime = z.object({
  dateTime: z.string().optional(),
  date: z.string().optional(),
});

const eventSchema = z.object({
  id: z.string(),
  status: z.string().optional(),
  summary: z.string().optional(),
  location: z.string().optional(),
  htmlLink: z.string().optional(),
  hangoutLink: z.string().optional(),
  start: eventTime,
  end: eventTime,
  attendees: z
    .array(
      z.object({
        email: z.string().optional(),
        displayName: z.string().optional(),
        self: z.boolean().optional(),
        responseStatus: z.string().optional(),
      }),
    )
    .optional(),
});

export type CalendarEvent = z.infer<typeof eventSchema>;

async function api<T>(
  token: string,
  path: string,
  schema: z.ZodType<T>,
  params?: URLSearchParams,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}${params ? `?${params}` : ""}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    cache: "no-store",
  });
  if (res.status === 403) {
    throw new GoogleError(
      "Google refused the request. Make sure the Google Calendar API is enabled for this project.",
    );
  }
  if (!res.ok)
    throw new GoogleError(
      "Google Calendar didn't respond. Try again in a moment.",
    );
  const parsed = schema.safeParse(await res.json());
  if (!parsed.success)
    throw new GoogleError("Google Calendar sent data Ithaka couldn't read.");
  return parsed.data;
}

export type CalendarSession = {
  token: string;
  timeZone: string;
  email: string | null;
};

export async function openCalendar(
  accountId: string,
): Promise<CalendarSession | null> {
  const access = await googleAccess(accountId, "calendar");
  if (!access) return null;
  const { timeZone } = await api(
    access.token,
    "/calendars/primary",
    z.object({ timeZone: z.string().default("UTC") }),
  );
  return { token: access.token, timeZone, email: access.email };
}

export async function listEvents(
  session: CalendarSession,
  from: Date,
  to: Date,
): Promise<CalendarEvent[]> {
  const params = new URLSearchParams({
    timeMin: from.toISOString(),
    timeMax: to.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "250",
    timeZone: session.timeZone,
  });
  const { items } = await api(
    session.token,
    "/calendars/primary/events",
    z.object({ items: z.array(eventSchema).default([]) }),
    params,
  );
  return items.filter((e) => e.status !== "cancelled");
}
