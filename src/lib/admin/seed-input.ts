import { z } from "zod";
import type { SeedStartup } from "@/db/seed/startups";
import { githubSchema, isGithubUrl, websiteSchema } from "@/lib/domain";

const MAX_STARTUPS = 5000;
const MAX_NAME = 200;

const name = z.string().trim().min(1, "Name can't be empty").max(MAX_NAME, `Name must be at most ${MAX_NAME} characters`);

const blankAsUndefined = (v: unknown) => (typeof v === "string" && !v.trim() ? undefined : v);

const startupSchema = z
  .object({
    name,
    founders: z.array(name).default([]),
    website: z.preprocess(blankAsUndefined, websiteSchema.optional()),
    github: z.preprocess(blankAsUndefined, githubSchema.optional()),
    github_repo: z.preprocess(blankAsUndefined, githubSchema.optional()),
  })
  .transform(({ github_repo, github, ...rest }) => ({ ...rest, github: github ?? github_repo }));

export const seedListSchema = z
  .array(startupSchema)
  .min(1, "No startups found.")
  .max(MAX_STARTUPS, `Too many startups (max ${MAX_STARTUPS} per import).`)
  .transform(merge);

const wrappedSchema = z.object({ startups: seedListSchema });

export type ParsedSeed = { ok: true; startups: SeedStartup[] } | { ok: false; error: string };

function merge(rows: SeedStartup[]): SeedStartup[] {
  const byName = new Map<string, { founders: Set<string>; website?: string; github?: string }>();
  for (const row of rows) {
    const entry = byName.get(row.name) ?? { founders: new Set<string>() };
    for (const f of row.founders) entry.founders.add(f);
    entry.website ??= row.website;
    entry.github ??= row.github;
    byName.set(row.name, entry);
  }
  return [...byName].map(([n, e]) => ({ name: n, founders: [...e.founders], website: e.website, github: e.github }));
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
      error: `JSON must be a list of { "name": "...", "website": "...", "github_repo": "...", "founders": ["..."] } (or { "startups": [...] }). ${describe(issue, (p) => `Problem at ${p.join(".")}`)}`,
    };
  }
  return { ok: true, startups: Array.isArray(parsed.data) ? parsed.data : parsed.data.startups };
}

const WITH_WEBSITE = /^(.*?)\s*\(([^()]*)\)\s*(?::(.*))?$/;

function splitLine(line: string) {
  const match = WITH_WEBSITE.exec(line);
  if (match) {
    const links = match[2].split(",").map((l) => l.trim());
    return {
      name: match[1],
      website: links.find((l) => l && !isGithubUrl(l)) ?? "",
      github: links.find((l) => isGithubUrl(l)) ?? "",
      founders: match[3] ?? "",
    };
  }
  const colon = line.indexOf(":");
  return colon === -1
    ? { name: line, website: "", github: "", founders: "" }
    : { name: line.slice(0, colon), website: "", github: "", founders: line.slice(colon + 1) };
}

function parseLines(raw: string): ParsedSeed {
  const rows: { name: string; website: string; github: string; founders: string[] }[] = [];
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
