import "server-only";
import { z } from "zod";
import type { ProfileDraft } from "@/lib/profile";
import { extractSections } from "./sections";
import { extract } from "./llm";

export { LlmError } from "./llm";

const userOut = z.object({
  name: z.string(),
  email: z.string(),
  role: z.string(),
  city: z.string(),
  country: z.string(),
  education: z.string(),
});
const experiencesOut = z.object({
  experiences: z.array(z.object({ company: z.string(), role: z.string(), description: z.string() })),
});
const projectsOut = z.object({
  projects: z.array(z.object({ name: z.string(), techStack: z.string(), description: z.string() })),
});

const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join("\n\n");

export async function parseResume(bytes: Uint8Array, fallback: { name: string | null; email: string }) {
  const doc = await extractSections(bytes);
  if (!doc.markdown.trim()) return { hasText: false as const };

  const { header, sections: s } = doc;
  const found = Object.keys(s).length > 0;
  const whole = doc.markdown;

  const [user, exps, projs] = await Promise.all([
    extract(
      userOut,
      `Extract the person's details:
- name: full name
- email
- role: their current job title or headline (if there is no headline, the title of their most recent job)
- city and country they are based in
- education: their highest or most recent degree with institution, on one line (e.g. "B.Tech Computer Science, Example University")`,
      found ? join(header, s.summary, s.education, s.experience) : whole,
    ),
    found && !s.experience
      ? { experiences: [] }
      : extract(
          experiencesOut,
          `List every job / internship in the WORK EXPERIENCE section, most recent first. For each: company, role (job title), description (the bullet points under it).`,
          found ? s.experience! : whole,
        ),
    found && !s.projects
      ? { projects: [] }
      : extract(
          projectsOut,
          `List every project in the PROJECTS section. For each: name, techStack (comma-separated technologies/tools used for that project, from lines like "Tech stack:", "Tools:", "Technologies:", "Built with" or a list after the project name), description (the bullet points, excluding the tech stack line).`,
          found ? s.projects! : whole,
        ),
  ]);

  const draft: ProfileDraft = {
    user: {
      ...user,
      name: user.name || fallback.name || "",
      email: user.email || fallback.email,
    },
    experiences: exps.experiences,
    projects: projs.projects,
  };
  return { hasText: true as const, draft };
}
