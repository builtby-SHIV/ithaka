import { z } from "zod";
import type { SeedStartup } from "@/db/seed/startups";
import { websiteSchema } from "@/lib/domain";

const MAX_STARTUPS = 5000;
const MAX_NAME = 200;

const name = z
  .string()
  .trim()
  .min(1, "Name can't be empty")
  .max(MAX_NAME, `Name must be at most ${MAX_NAME} characters`);

const startupSchema = z.object({
  name,
  founders: z.array(name).default([]),
  website: z.preprocess((v) => (typeof v === "string" && !v.trim() ? undefined : v), websiteSchema.optional()),
});

export const seedListSchema = z
  .array(startupSchema)
  .min(1, "No startups found.")
  .max(MAX_STARTUPS, `Too many startups (max ${MAX_STARTUPS} per import).`)
  .transform(merge);

const wrappedSchema = z.object({ startups: seedListSchema });

export type ParsedSeed = { ok: true; startups: SeedStartup[] } | { ok: false; error: string };

function merge(rows: SeedStartup[]): SeedStartup[] {
  const byName = new Map<string, { founders: Set<string>; website?: string }>();
  for (const row of rows) {
    const entry = byName.get(row.name) ?? { founders: new Set<string>() };
    for (const f of row.founders) entry.founders.add(f);
    entry.website ??= row.website;
    byName.set(row.name, entry);
  }
  return [...byName].map(([n, e]) => ({ name: n, founders: [...e.founders], website: e.website }));
}

function describe(issue: z.core.$ZodIssue, where: (path: PropertyKey[]) => string) {
  return issue.path.length ? `${where(issue.path)}: ${issue.message}` : issue.message;
}

function parseJson(raw: string): ParsedSeed {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    return { ok: false, error: `Invalid JSON: ${e instanceof Error ? e.message : "could not parse"}` };
  }
  const parsed = Array.isArray(data) ? seedListSchema.safeParse(data) : wrappedSchema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      error: `JSON must be a list of { "name": "...", "website": "...", "founders": ["..."] } (or { "startups": [...] }). ${describe(issue, (p) => `Problem at ${p.join(".")}`)}`,
    };
  }
  return { ok: true, startups: Array.isArray(parsed.data) ? parsed.data : parsed.data.startups };
}

const WITH_WEBSITE = /^(.*?)\s*\(([^()]*)\)\s*(?::(.*))?$/;

function splitLine(line: string) {
  const match = WITH_WEBSITE.exec(line);
  if (match) return { name: match[1], website: match[2], founders: match[3] ?? "" };
  const colon = line.indexOf(":");
  return colon === -1
    ? { name: line, website: "", founders: "" }
    : { name: line.slice(0, colon), website: "", founders: line.slice(colon + 1) };
}

function parseLines(raw: string): ParsedSeed {
  const rows: { name: string; website: string; founders: string[] }[] = [];
  const lineNumbers: number[] = [];
  raw.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const parts = splitLine(line);
    rows.push({ ...parts, founders: parts.founders.split(",").filter((f) => f.trim()) });
    lineNumbers.push(i + 1);
  });
  const parsed = seedListSchema.safeParse(rows);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: describe(issue, (p) => `Line ${lineNumbers[Number(p[0])]}`) };
  }
  return { ok: true, startups: parsed.data };
}

export function parseSeedInput(raw: string): ParsedSeed {
  const text = raw.replace(/^﻿/, "").trim();
  if (!text) return { ok: false, error: "Nothing to import." };
  return /^[[{]/.test(text) ? parseJson(text) : parseLines(text);
}
