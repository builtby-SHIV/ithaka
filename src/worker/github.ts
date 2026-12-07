import { z } from "zod";
import { tokens } from "./candidates";
import { domainFromWebsite } from "../lib/domain";

const API = "https://api.github.com";
const MAX_PROFILES_PER_POOL = 10;
const MAX_SEARCH_RESULTS = 5;
const COMMITS_TO_SCAN = 50;

export class GithubRateLimitError extends Error {
  constructor(readonly resetAt: Date) {
    super(`GitHub rate limit reached, resets at ${resetAt.toISOString()}`);
  }
}

const account = z.object({ login: z.string(), type: z.string() });
const accountList = z.array(account);
const searchResult = z.object({ items: z.array(account) });
const profileSchema = z.object({
  login: z.string(),
  name: z.string().nullable(),
  email: z.string().nullable(),
  company: z.string().nullable(),
  blog: z.string().nullable(),
  bio: z.string().nullable(),
});

const commitSearch = z.object({
  items: z.array(z.object({ commit: z.object({ author: z.object({ email: z.string() }).nullable() }) })),
});

type Profile = z.infer<typeof profileSchema>;

export type GithubMatch = {
  login: string;
  email: string | null;
  via: "org" | "contributors" | "search";
  emailFrom: "profile" | "commits" | null;
};

export type GithubTarget = { github: string; startupName: string; website: string | null };

async function request<T extends z.ZodType>(path: string, schema: T): Promise<z.infer<T> | null> {
  const res = await fetch(`${API}${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "ithaka-email-finder",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    signal: AbortSignal.timeout(20_000),
  });
  if ((res.status === 403 || res.status === 429) && res.headers.get("x-ratelimit-remaining") === "0") {
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    throw new GithubRateLimitError(new Date(Number.isFinite(reset) && reset > 0 ? reset * 1000 : Date.now() + 60 * 60 * 1000));
  }
  if (res.status === 429 || (res.status === 403 && res.headers.get("retry-after"))) {
    const wait = Number(res.headers.get("retry-after")) || 60;
    throw new GithubRateLimitError(new Date(Date.now() + wait * 1000));
  }
  if (res.status === 404 || res.status === 204 || res.status === 422) return null;
  if (!res.ok) throw new Error(`GitHub ${path} returned ${res.status}`);
  const parsed = schema.safeParse(await res.json());
  if (!parsed.success) throw new Error(`GitHub ${path} returned an unexpected response`);
  return parsed.data;
}

const cache = new Map<string, Promise<unknown>>();

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  let hit = cache.get(key) as Promise<T> | undefined;
  if (!hit) {
    hit = load().catch((e) => {
      cache.delete(key);
      throw e;
    });
    cache.set(key, hit);
  }
  return hit;
}

function humans(list: z.infer<typeof accountList> | null): string[] {
  return (list ?? []).filter((a) => a.type === "User").map((a) => a.login);
}

const orgMembers = (org: string) =>
  cached(`members:${org}`, async () => humans(await request(`/orgs/${org}/public_members?per_page=100`, accountList)));

const contributors = (repo: string) =>
  cached(`contributors:${repo}`, async () => humans(await request(`/repos/${repo}/contributors?per_page=100`, accountList)));

const profile = (login: string) => cached(`user:${login}`, () => request(`/users/${login}`, profileSchema));

const searchByName = (name: string) =>
  cached(`search:${name}`, async () => {
    const q = encodeURIComponent(`${name} in:name type:user`);
    const result = await request(`/search/users?q=${q}&per_page=${MAX_SEARCH_RESULTS}`, searchResult);
    return humans(result?.items ?? null);
  });

const commitEmails = (login: string) =>
  cached(`commits:${login}`, async () => {
    const q = encodeURIComponent(`author:${login}`);
    const result = await request(`/search/commits?q=${q}&sort=author-date&order=desc&per_page=${COMMITS_TO_SCAN}`, commitSearch);
    return (result?.items ?? []).flatMap((i) => (i.commit.author ? [i.commit.author.email] : []));
  });

function isNoreply(email: string): boolean {
  const domain = email.split("@")[1] ?? "";
  return domain === "github.com" || domain.endsWith(".github.com") || /(^|[.@])noreply/.test(email);
}

function onDomain(email: string, domain: string | null): boolean {
  if (!domain) return false;
  const host = email.split("@")[1] ?? "";
  return host === domain || host.endsWith(`.${domain}`);
}

async function emailFromCommits(login: string, target: GithubTarget): Promise<string | null> {
  const counts = new Map<string, number>();
  for (const raw of await commitEmails(login)) {
    const email = cleanEmail(raw);
    if (email && !isNoreply(email)) counts.set(email, (counts.get(email) ?? 0) + 1);
  }
  const domain = target.website ? domainFromWebsite(target.website) : null;
  const ranked = [...counts].sort(([a, ca], [b, cb]) => Number(onDomain(b, domain)) - Number(onDomain(a, domain)) || cb - ca);
  return ranked[0]?.[0] ?? null;
}

async function withEmail(p: Profile, via: GithubMatch["via"], target: GithubTarget): Promise<GithubMatch> {
  const fromProfile = cleanEmail(p.email);
  if (fromProfile) return { login: p.login, email: fromProfile, via, emailFrom: "profile" };
  const fromCommits = await emailFromCommits(p.login, target);
  return { login: p.login, email: fromCommits, via, emailFrom: fromCommits ? "commits" : null };
}

function nameMatches(founder: string, profileName: string | null): boolean {
  if (!profileName) return false;
  const want = tokens(founder);
  const have = new Set(tokens(profileName));
  if (want.length === 0) return false;
  return have.has(want[0]) && have.has(want[want.length - 1]);
}

function loginLooksLike(founder: string, login: string): boolean {
  const l = login.toLowerCase().replace(/[^a-z0-9]/g, "");
  const parts = tokens(founder).filter((t) => t.length >= 3);
  return parts.some((p) => l.includes(p));
}

function affiliated(p: Profile, target: GithubTarget): boolean {
  const owner = target.github.split("/")[0].toLowerCase();
  const domain = target.website ? domainFromWebsite(target.website) : null;
  const startup = target.startupName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const text = [p.company, p.blog, p.bio].filter(Boolean).join(" ").toLowerCase();
  const compact = text.replace(/[^a-z0-9]/g, "");
  return text.includes(owner) || (domain !== null && text.includes(domain)) || (startup.length >= 4 && compact.includes(startup));
}

function cleanEmail(email: string | null): string | null {
  const parsed = z.email().safeParse(email?.trim().toLowerCase());
  return parsed.success ? parsed.data : null;
}

async function firstMatch(founder: string, logins: string[]): Promise<Profile | null> {
  for (const login of logins.filter((l) => loginLooksLike(founder, l)).slice(0, MAX_PROFILES_PER_POOL)) {
    const p = await profile(login);
    if (p && nameMatches(founder, p.name)) return p;
  }
  return null;
}

export async function findFounderOnGithub(founder: string, target: GithubTarget): Promise<GithubMatch | null> {
  const [owner, repo] = target.github.split("/");

  const members = await orgMembers(owner);
  const inOrg = await firstMatch(founder, members);
  if (inOrg) return withEmail(inOrg, "org", target);

  const team = repo ? await contributors(`${owner}/${repo}`) : [];
  const inRepo = await firstMatch(founder, team);
  if (inRepo) return withEmail(inRepo, "contributors", target);

  const known = new Set([...members, ...team].map((l) => l.toLowerCase()));
  for (const login of await searchByName(founder)) {
    const p = await profile(login);
    if (!p || !nameMatches(founder, p.name)) continue;
    if (known.has(login.toLowerCase()) || affiliated(p, target)) {
      return withEmail(p, "search", target);
    }
  }
  return null;
}
