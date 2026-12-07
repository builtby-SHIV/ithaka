import { eq } from "drizzle-orm";
import type { PgBoss } from "pg-boss";
import { z } from "zod";
import { founders, startups } from "../db/schema";
import { chatJson } from "../lib/ollama";
import {
  INDEX_STARTUP,
  VERIFY_FOUNDER,
  type IndexStartupJob,
  type VerifyFounderJob,
} from "../lib/queue/boss";
import { isAiStartup } from "./candidates";
import type { WorkerDb } from "./db";

const FETCH_TIMEOUT_MS = 15_000;
const MAX_HTML_BYTES = 1_500_000;
const MAX_PAGE_CHARS = 5_000;
const MAX_README_CHARS = 3_000;
const ABOUT_PATHS = ["/about", "/about-us", "/company"];
const USER_AGENT = "Mozilla/5.0 (compatible; IthakaResearch/1.0)";

const profileOutput = z.object({
  description: z.string().trim().max(600),
  tags: z.array(z.string().trim().min(2).max(40)).max(8),
});

const SYSTEM = `You write short, factual profiles of startups from text taken from their own website and code repository.
Rules:
- Use only the provided text. Never invent customers, funding, numbers, team size or technology.
- description: 2 or 3 plain sentences saying what the company builds, for whom, and anything distinctive. Empty string if the text doesn't say what they do.
- tags: 3 to 8 short lowercase tags for the product area, market and main technologies (for example "product analytics", "open source", "voice ai", "fintech", "typescript"). Empty list if unclear.`;

function decode(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}

function meta(html: string, name: string): string | null {
  const re = new RegExp(
    `<meta[^>]+(?:name|property)=["']${name}["'][^>]*>`,
    "i",
  );
  const tag = html.match(re)?.[0];
  return tag?.match(/content=(["'])([\s\S]*?)\1/i)?.[2] ?? null;
}

export function pageText(html: string): string {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const description = meta(html, "description") ?? meta(html, "og:description");
  const body = html
    .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(p|div|li|h[1-6]|section|article|br|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const lines = decode(body)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 2);
  const unique = [...new Set(lines)];
  return [
    title && `Title: ${decode(title).trim()}`,
    description && `Description: ${decode(description).trim()}`,
    unique.join("\n"),
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, MAX_PAGE_CHARS);
}

async function fetchHtml(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html"))
      return null;
    const html = await res.text();
    return html.slice(0, MAX_HTML_BYTES);
  } catch {
    return null;
  }
}

async function fetchReadme(github: string): Promise<string | null> {
  const [owner, repo] = github.split("/");
  const url = repo
    ? `https://api.github.com/repos/${owner}/${repo}/readme`
    : `https://api.github.com/orgs/${owner}`;
  try {
    const res = await fetch(url, {
      headers: {
        Accept: repo
          ? "application/vnd.github.raw"
          : "application/vnd.github+json",
        "User-Agent": "ithaka-research",
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    if (!repo) {
      const org = z
        .object({ description: z.string().nullable() })
        .safeParse(await res.json());
      return org.success ? org.data.description : null;
    }
    const text = (await res.text())
      .replace(/<[^>]+>/g, " ")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\n{3,}/g, "\n\n");
    return text.slice(0, MAX_README_CHARS);
  } catch {
    return null;
  }
}

export async function gatherSources(
  website: string | null,
  github: string | null,
): Promise<string[]> {
  const sources: string[] = [];
  if (website) {
    const home = await fetchHtml(website);
    if (home) sources.push(`## Homepage (${website})\n${pageText(home)}`);
    for (const path of ABOUT_PATHS) {
      const url = new URL(path, website).href;
      const about = await fetchHtml(url);
      if (about) {
        const text = pageText(about);
        if (text.length > 200) {
          sources.push(`## About page (${url})\n${text}`);
          break;
        }
      }
    }
  }
  if (github) {
    const readme = await fetchReadme(github);
    if (readme?.trim()) sources.push(`## GitHub (${github})\n${readme.trim()}`);
  }
  return sources;
}

export async function researchStartup(
  db: WorkerDb,
  boss: PgBoss,
  startupId: string,
): Promise<string> {
  const [startup] = await db
    .select()
    .from(startups)
    .where(eq(startups.id, startupId))
    .limit(1);
  if (!startup) return "startup no longer exists";

  const sources = await gatherSources(startup.website, startup.github);
  if (sources.length === 0) return "no website text could be fetched";

  const profile = await chatJson(
    profileOutput,
    SYSTEM,
    `Startup: ${startup.name}\n\n${sources.join("\n\n")}`,
  );
  const tags = [...new Set(profile.tags.map((t) => t.toLowerCase()))];
  await db
    .update(startups)
    .set({
      description: profile.description || startup.description,
      tags: tags.length ? tags : startup.tags,
    })
    .where(eq(startups.id, startupId));

  await boss.send(INDEX_STARTUP, { startupId } satisfies IndexStartupJob, {
    singletonKey: startupId,
  });

  const becameAi =
    tags.length > 0 &&
    !isAiStartup(startup.name, startup.tags) &&
    isAiStartup(startup.name, tags);
  if (becameAi && !startup.emailDomain) {
    const team = await db
      .select({ id: founders.id })
      .from(founders)
      .where(eq(founders.startupId, startupId));
    if (team.length) {
      await boss.insert(
        VERIFY_FOUNDER,
        team.map((f) => ({
          data: { founderId: f.id } satisfies VerifyFounderJob,
          singletonKey: f.id,
        })),
      );
    }
  }
  return `${profile.description ? "described" : "no description"}, ${tags.length} tags from ${sources.length} sources${becameAi ? ", re-queued founders for .ai domains" : ""}`;
}
