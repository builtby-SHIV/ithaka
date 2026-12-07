import { Resolver } from "node:dns/promises";
import { domainFromWebsite } from "../lib/domain";

export function tokens(value: string): string[] {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[\s\-]+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean);
}

export function emailLocalParts(fullName: string): string[] {
  const parts = tokens(fullName);
  if (parts.length === 0) return [];
  const first = parts[0];
  if (parts.length === 1) return [first];
  const last = parts[parts.length - 1];
  if (last.length === 1) return [first, `${first}${last}`, `${first}.${last}`];
  const f = first[0];
  const l = last[0];
  return [
    ...new Set([
      first,
      `${first}.${last}`,
      `${first}${last}`,
      `${f}${last}`,
      `${f}.${last}`,
      last,
      `${first}_${last}`,
      `${first}${l}`,
      `${last}.${first}`,
    ]),
  ];
}

const AI_TAG = /^(ai|genai|gen ai|llm|llms|artificial intelligence|machine learning|ml)$|\bai\b/i;

export function isAiStartup(name: string, tags: string[] | null): boolean {
  return /\bai\b/i.test(name) || (tags ?? []).some((t) => AI_TAG.test(t.trim()));
}

export function guessedDomains(name: string, ai: boolean): string[] {
  const words = tokens(name);
  const base = (ai && words.length > 1 && words[words.length - 1] === "ai" ? words.slice(0, -1) : words).join("");
  if (!base) return [];
  const guesses = [`${base}.com`, `get${base}.com`, `try${base}.com`];
  if (ai) guesses.unshift(`${base}.ai`, `${base}ai.com`);
  return guesses;
}

export function candidateDomains(startup: {
  name: string;
  website: string | null;
  tags: string[] | null;
  emailDomain: string | null;
}): string[] {
  if (startup.emailDomain) return [startup.emailDomain];
  const ai = isAiStartup(startup.name, startup.tags);
  const fromWebsite = startup.website ? [domainFromWebsite(startup.website)] : [];
  const guesses = !startup.website || ai ? guessedDomains(startup.name, ai) : [];
  return [...new Set([...fromWebsite, ...guesses])];
}

const NO_MAIL = new Set(["ENODATA", "ENOTFOUND", "NXDOMAIN"]);

function resolver(servers?: string[]) {
  const r = new Resolver({ timeout: 5_000, tries: 2 });
  if (servers) r.setServers(servers);
  return r;
}

const resolvers = [resolver(), resolver(["1.1.1.1", "8.8.8.8"])];

export class DnsUnavailableError extends Error {}

export async function acceptsMail(domain: string): Promise<boolean> {
  let lastError: unknown;
  for (const r of resolvers) {
    try {
      const records = await r.resolveMx(domain);
      return records.some((record) => record.exchange && record.exchange !== ".");
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code ?? "";
      if (NO_MAIL.has(code)) return false;
      lastError = e;
    }
  }
  throw new DnsUnavailableError(`MX lookup failed for ${domain}: ${lastError instanceof Error ? lastError.message : lastError}`);
}
