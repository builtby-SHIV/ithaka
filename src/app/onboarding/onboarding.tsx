"use client";

import { useState, useTransition } from "react";
import {
  emptyExperience,
  emptyProject,
  profileSchema,
  type ExperienceDraft,
  type ProfileDraft,
  type ProjectDraft,
} from "@/lib/profile";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { saveProfile } from "./actions";

export function Onboarding({ saved }: { saved: ProfileDraft | null }) {
  const [draft, setDraft] = useState<ProfileDraft | null>(saved);

  if (!draft) return <UploadStep onParsed={setDraft} />;
  return <ConfirmStep draft={draft} setDraft={setDraft} onReupload={() => setDraft(null)} />;
}

function UploadStep({ onParsed }: { onParsed: (d: ProfileDraft) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return setError("Choose your resume first.");
    setError(null);
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return setError("Please choose a PDF file.");
    }
    if (file.size > 5 * 1024 * 1024) return setError("File must be under 5 MB.");

    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/resume/parse", { method: "POST", body }).catch(() => null);
    setUploading(false);

    const data = await res?.json().catch(() => ({}));
    if (!res?.ok) return setError(data?.error ?? "Upload failed. Try again.");
    onParsed(data.draft);
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <Field>
            <Label htmlFor="resume">Resume (PDF, up to 5 MB)</Label>
            <Input
              id="resume"
              type="file"
              accept="application/pdf,.pdf"
              disabled={uploading}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </Field>
          {uploading && <Alert variant="info">Reading your resume. This usually takes under a minute.</Alert>}
          {error && <Alert variant="error">{error}</Alert>}
          <Button type="submit" loading={uploading} className="w-full sm:w-auto sm:self-start">
            {uploading ? "Reading resume…" : "Upload resume"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function ConfirmStep({
  draft,
  setDraft,
  onReupload,
}: {
  draft: ProfileDraft;
  setDraft: (d: ProfileDraft) => void;
  onReupload: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const setUser = (k: keyof ProfileDraft["user"], v: string) => setDraft({ ...draft, user: { ...draft.user, [k]: v } });
  const setExp = (i: number, k: keyof ExperienceDraft, v: string) =>
    setDraft({ ...draft, experiences: draft.experiences.map((e, j) => (j === i ? { ...e, [k]: v } : e)) });
  const setProj = (i: number, k: keyof ProjectDraft, v: string) =>
    setDraft({ ...draft, projects: draft.projects.map((p, j) => (j === i ? { ...p, [k]: v } : p)) });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = profileSchema.safeParse(draft);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(null);
    startSaving(async () => {
      const res = await saveProfile(parsed.data);
      if (res?.error) setError(res.error);
    });
  }

  const userFields: [keyof ProfileDraft["user"], string, string][] = [
    ["name", "Name", "name"],
    ["email", "Email", "email"],
    ["role", "Current role or headline", "organization-title"],
    ["city", "City", "address-level2"],
    ["country", "Country", "country-name"],
    ["education", "Education", "off"],
  ];

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <Alert variant="info" className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
        This is what Ithaka read from your resume. Fix anything that&apos;s wrong, then save.
        <Button type="button" variant="link" onClick={onReupload} className="text-accent-ink">
          Upload a different resume
        </Button>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>About you</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {userFields.map(([key, text, auto]) => (
            <Field key={key} className={key === "education" || key === "role" ? "sm:col-span-2" : undefined}>
              <Label htmlFor={`user-${key}`}>{text}</Label>
              <Input
                id={`user-${key}`}
                required
                autoComplete={auto}
                type={key === "email" ? "email" : "text"}
                value={draft.user[key]}
                onChange={(e) => setUser(key, e.target.value)}
              />
            </Field>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Experience</CardTitle>
          <CardDescription>Roles you&apos;ve held. Ithaka matches on what you did, so keep the details.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {draft.experiences.map((exp, i) => (
            <fieldset key={i} className="flex flex-col gap-3 rounded-[12px] border border-line bg-white p-4">
              <legend className="sr-only">Experience {i + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <Label htmlFor={`exp-${i}-company`}>Company</Label>
                  <Input id={`exp-${i}-company`} value={exp.company} onChange={(e) => setExp(i, "company", e.target.value)} />
                </Field>
                <Field>
                  <Label htmlFor={`exp-${i}-role`}>Role</Label>
                  <Input id={`exp-${i}-role`} value={exp.role} onChange={(e) => setExp(i, "role", e.target.value)} />
                </Field>
              </div>
              <Field>
                <Label htmlFor={`exp-${i}-description`}>What you did</Label>
                <Textarea
                  id={`exp-${i}-description`}
                  rows={4}
                  value={exp.description}
                  onChange={(e) => setExp(i, "description", e.target.value)}
                />
              </Field>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="self-end"
                onClick={() => setDraft({ ...draft, experiences: draft.experiences.filter((_, j) => j !== i) })}
              >
                Remove experience
              </Button>
            </fieldset>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => setDraft({ ...draft, experiences: [...draft.experiences, emptyExperience()] })}
          >
            Add experience
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Projects</CardTitle>
          <CardDescription>Things you built. These carry the most weight in matching.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {draft.projects.map((proj, i) => (
            <fieldset key={i} className="flex flex-col gap-3 rounded-[12px] border border-line bg-white p-4">
              <legend className="sr-only">Project {i + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <Label htmlFor={`proj-${i}-name`}>Project name</Label>
                  <Input id={`proj-${i}-name`} value={proj.name} onChange={(e) => setProj(i, "name", e.target.value)} />
                </Field>
                <Field>
                  <Label htmlFor={`proj-${i}-stack`}>Tech stack</Label>
                  <Input
                    id={`proj-${i}-stack`}
                    value={proj.techStack}
                    onChange={(e) => setProj(i, "techStack", e.target.value)}
                  />
                </Field>
              </div>
              <Field>
                <Label htmlFor={`proj-${i}-description`}>Description</Label>
                <Textarea
                  id={`proj-${i}-description`}
                  rows={4}
                  value={proj.description}
                  onChange={(e) => setProj(i, "description", e.target.value)}
                />
              </Field>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="self-end"
                onClick={() => setDraft({ ...draft, projects: draft.projects.filter((_, j) => j !== i) })}
              >
                Remove project
              </Button>
            </fieldset>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => setDraft({ ...draft, projects: [...draft.projects, emptyProject()] })}
          >
            Add project
          </Button>
        </CardContent>
      </Card>

      {error && <Alert variant="error">{error}</Alert>}
      <div className="sticky bottom-0 -mx-4 border-t border-line bg-canvas/90 px-4 py-3 backdrop-blur-md sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <Button type="submit" loading={saving} size="lg" className="w-full sm:w-auto">
          {saving ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
