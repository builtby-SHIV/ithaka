import { z } from "zod";

export const websiteSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .transform((value, ctx) => {
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
      if (!url.hostname.includes(".")) throw new Error();
      url.hash = "";
      url.search = "";
      return url.href.replace(/\/$/, "");
    } catch {
      ctx.addIssue({ code: "custom", message: `Invalid website "${value}"` });
      return z.NEVER;
    }
  });

export function domainFromWebsite(website: string): string {
  return new URL(website).hostname.toLowerCase().replace(/^www\./, "");
}

const GITHUB_NAME = /^[a-z0-9](?:[a-z0-9._-]{0,99})$/i;

export const githubSchema = z
  .string()
  .trim()
  .min(1)
  .max(300)
  .transform((value, ctx) => {
    const path = value
      .replace(/^https?:\/\//i, "")
      .replace(/^(www\.)?github\.com\/?/i, "")
      .replace(/\.git$/i, "")
      .replace(/[?#].*$/, "")
      .split("/")
      .filter(Boolean)
      .slice(0, 2);
    if (path.length === 0 || !path.every((p) => GITHUB_NAME.test(p))) {
      ctx.addIssue({ code: "custom", message: `Invalid GitHub org or repo "${value}"` });
      return z.NEVER;
    }
    return path.join("/");
  });

export function isGithubUrl(value: string): boolean {
  return /^(https?:\/\/)?(www\.)?github\.com\//i.test(value.trim());
}
