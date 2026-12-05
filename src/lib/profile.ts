import { z } from "zod";

const required = (label: string) => z.string().trim().min(1, `${label} is required`).max(500);
const optional = (max = 500) => z.string().trim().max(max);

export const profileSchema = z.object({
  user: z.object({
    name: required("Name"),
    email: z.email("Enter a valid email").trim().toLowerCase(),
    role: required("Role"),
    city: required("City"),
    country: required("Country"),
    education: required("Education"),
  }),
  experiences: z
    .array(z.object({ company: optional(), role: optional(), description: optional(5000) }))
    .max(50),
  projects: z
    .array(z.object({ name: optional(), techStack: optional(), description: optional(5000) }))
    .max(50),
});

export type ProfileDraft = z.infer<typeof profileSchema>;
export type ExperienceDraft = ProfileDraft["experiences"][number];
export type ProjectDraft = ProfileDraft["projects"][number];

export const emptyExperience = (): ExperienceDraft => ({ company: "", role: "", description: "" });
export const emptyProject = (): ProjectDraft => ({ name: "", techStack: "", description: "" });
