import { parseDocument, type Block } from "docmarrow";

export type SectionKey =
  "projects" | "leadership" | "experience" | "education" | "skills" | "summary" | "certifications" | "achievements";

const SECTION_KEYWORDS: [SectionKey, string[]][] = [
  ["projects", ["project", "projects", "portfolio"]],
  [
    "leadership",
    [
      "leadership",
      "volunteer",
      "volunteering",
      "extracurricular",
      "extra curricular",
      "responsibility",
      "responsibilities",
      "activities",
    ],
  ],
  [
    "experience",
    [
      "experience",
      "experiences",
      "work",
      "employment",
      "internship",
      "internships",
      "career",
      "work history",
      "professional background",
    ],
  ],
  [
    "education",
    ["education", "academic", "academics", "qualification", "qualifications", "degree", "degrees", "schooling", "coursework"],
  ],
  [
    "skills",
    [
      "skills",
      "skill",
      "tools",
      "tool",
      "technologies",
      "technology",
      "tech stack",
      "stack",
      "competencies",
      "expertise",
      "proficiencies",
    ],
  ],
  ["summary", ["summary", "profile", "about", "about me", "objective", "overview"]],
  ["certifications", ["certification", "certifications", "certificates", "certificate", "licenses", "courses"]],
  ["achievements", ["achievements", "achievement", "awards", "award", "honors", "honours", "accomplishments"]],
];

const MATCHERS = SECTION_KEYWORDS.map(([key, words]) => {
  const alts = words.map((w) => w.replace(/\s+/g, "\\s+")).join("|");
  return [key, new RegExp(`\\b(?:${alts})\\b`, "i")] as const;
});

const MAX_HEADING_CHARS = 50;
const MAX_HEADING_WORDS = 5;

export function matchSection(heading: string): SectionKey | null {
  const text = heading.replace(/[^\p{L}\p{N}&\s]/gu, " ").trim();
  if (!text || text.length > MAX_HEADING_CHARS) return null;
  for (const [key, re] of MATCHERS) if (re.test(text)) return key;
  return null;
}

function blockToMarkdown(b: Block): string {
  switch (b.type) {
    case "heading":
      return `${"#".repeat(b.level)} ${b.text}`;
    case "list":
      return b.items.map((i) => `${"  ".repeat(i.level)}- ${i.text}`).join("\n");
    case "table":
      return b.rows.map((r) => `| ${r.join(" | ")} |`).join("\n");
    case "figure":
      return "";
    default:
      return b.text;
  }
}

export type ResumeSections = {
  header: string;
  sections: Partial<Record<SectionKey, string>>;
  other: string;
  markdown: string;
  pageCount: number;
};

export async function extractSections(bytes: Uint8Array): Promise<ResumeSections> {
  const doc = await parseDocument(bytes);

  const parts: Record<string, string[]> = { header: [] };
  let current: string = "header";
  let lastKnownHeadingLevel: number | null = null;

  for (const block of doc.blocks) {
    const text = block.type === "heading" || block.type === "paragraph" ? block.text : null;
    const isHeadingBlock = block.type === "heading";
    const isShortParagraph = block.type === "paragraph" && text !== null && text.split(/\s+/).length <= MAX_HEADING_WORDS;

    const key = text && (isHeadingBlock || isShortParagraph) ? matchSection(text) : null;
    if (key) {
      current = key;
      if (isHeadingBlock) lastKnownHeadingLevel = block.level;
      continue;
    }
    if (isHeadingBlock && lastKnownHeadingLevel !== null && block.level <= lastKnownHeadingLevel) {
      current = "other";
    }

    const md = blockToMarkdown(block);
    if (md) (parts[current] ??= []).push(md);
  }

  const join = (k: string) => (parts[k] ?? []).join("\n\n").trim();
  const sections: ResumeSections["sections"] = {};
  for (const [key] of SECTION_KEYWORDS) {
    const body = join(key);
    if (body) sections[key] = body;
  }

  return {
    header: join("header"),
    sections,
    other: join("other"),
    markdown: doc.markdown,
    pageCount: doc.meta.pageCount,
  };
}
