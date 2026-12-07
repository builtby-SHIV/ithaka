import { GOAL_LABELS, TEMPLATES, type Goal } from "./templates";

export type DraftContext = {
  goal: Goal;
  role: string | null;
  instruction: string | null;
  candidate: {
    name: string;
    headline: string;
    city: string;
    country: string;
    education: string;
    experiences: { company: string | null; role: string | null; description: string | null; summary: string | null }[];
    projects: { name: string | null; techStack: string | null; description: string | null; summary: string | null }[];
  };
  startup: { name: string; website: string | null; description: string | null; tags: string[] | null };
  founderName: string;
  overlap: string[];
  original: { subject: string; body: string } | null;
  previous: { subject: string; body: string } | null;
};

const PRINCIPLES = `You write cold emails from a job seeker (the candidate) to a startup founder. Write as the candidate, in first person.

How a cold email earns attention:
- Founders get hundreds of emails a day. The subject has to earn the open: short and specific, showing research or sparking genuine curiosity (for example "product engineer at posthog"). Lowercase is fine. Never clickbait, never fake urgency, never anything misleading.
- Once they open it, you compete for their attention. Set context in the first two lines: who the candidate is, the one or two things they have done that matter to this startup, and why they are writing.
- Show research: mention something specific about the startup taken from the "Startup" section only. If little is given, keep it brief rather than guessing. Never state what technology the startup uses unless the "Startup" section says so.
- Prove it with specifics from the candidate's profile: concrete projects, technologies and results. Real numbers are powerful, but only if they appear in the profile.
- End with one easy ask, such as a 15 minute chat.
- Keep the body between 60 and 150 words. Plain text with short paragraphs. No markdown. Use "•" only if listing two highlights.
- Sound like a real person. No buzzwords ("passionate", "synergy", "leverage"), no flattery, no "I hope this email finds you well".

Hard rules:
- Use only facts given about the candidate and the startup. Never invent numbers, users, revenue, employers, product usage, mutual friends, funding news or anything else.
- If a template mentions something that is missing (portfolio link, metrics, a referral source), leave it out. Never output placeholders like [link], [Company] or [Your Name].
- Greet the founder by first name. Sign off with the candidate's full name.
- The reference emails show style and structure only. Adapt them to this candidate and startup; never copy their facts.`;

function section(title: string, lines: (string | null | undefined | false)[]): string {
  const body = lines.filter(Boolean).join("\n");
  return body ? `## ${title}\n${body}` : "";
}

export function buildSystemPrompt(goal: Goal): string {
  const refs = TEMPLATES[goal].map((t, i) => `### Reference email ${i + 1}\n${t}`).join("\n\n");
  return `${PRINCIPLES}\n\nGoal of this email: ${GOAL_LABELS[goal]}.\n\n${refs}`;
}

export function buildUserPrompt(ctx: DraftContext): string {
  const c = ctx.candidate;
  const firstName = ctx.founderName.trim().split(/\s+/)[0];
  return [
    section("Candidate", [
      `Name: ${c.name}`,
      `Headline: ${c.headline}`,
      `Location: ${c.city}, ${c.country}`,
      `Education: ${c.education}`,
    ]),
    section(
      "Candidate experience",
      c.experiences.map((e) =>
        [`- ${[e.role, e.company].filter(Boolean).join(" at ")}`, e.summary ?? e.description].filter(Boolean).join("\n  "),
      ),
    ),
    section(
      "Candidate projects",
      c.projects.map((p) =>
        [`- ${p.name ?? "Project"}${p.techStack ? ` (${p.techStack})` : ""}`, p.summary ?? p.description]
          .filter(Boolean)
          .join("\n  "),
      ),
    ),
    section("Startup", [
      `Name: ${ctx.startup.name}`,
      ctx.startup.website && `Website: ${ctx.startup.website}`,
      ctx.startup.description && `About: ${ctx.startup.description}`,
      ctx.startup.tags?.length ? `Tags: ${ctx.startup.tags.join(", ")}` : null,
    ]),
    section("Founder", [`Name: ${ctx.founderName} (greet as "${firstName}")`]),
    section(
      "Private hint: topics where the candidate's background overlaps with the startup (use only to choose which of the candidate's facts to lead with; never write these words in the email and never claim the startup uses them)",
      [ctx.overlap.length > 0 && ctx.overlap.join(", ")],
    ),
    section("Role the candidate is interested in", [ctx.role]),
    section("Original email being followed up", [ctx.original && `Subject: ${ctx.original.subject}\n${ctx.original.body}`]),
    section(
      "Previous draft the candidate did not like. Write a clearly different version: a new subject line, a different opening sentence, and a different angle or lead fact. Do not reuse its sentences",
      [ctx.previous && `Subject: ${ctx.previous.subject}\n${ctx.previous.body}`],
    ),
    section("Extra instruction from the candidate (follow it unless it breaks a hard rule)", [ctx.instruction]),
    "Write the email now. Return the subject and the body separately; do not repeat the subject inside the body.",
  ]
    .filter(Boolean)
    .join("\n\n");
}
