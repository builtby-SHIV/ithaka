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
