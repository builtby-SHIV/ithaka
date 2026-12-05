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
    if (!file) return;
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
    if (!res?.ok) return setError(data?.error ?? "Upload failed.");
    onParsed(data.draft);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <p className="text-gray-600">Upload your resume (PDF). You&apos;ll review everything before it&apos;s saved.</p>
      <input
        type="file"
        accept="application/pdf,.pdf"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        className="rounded border p-2"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={!file || uploading} className="rounded bg-black p-2 font-medium text-white disabled:opacity-50">
        {uploading ? "Parsing resume..." : "Upload resume"}
      </button>
    </form>
  );
}

const input = "w-full rounded border p-2";
const label = "flex flex-col gap-1 text-sm font-medium";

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

  const userFields: [keyof ProfileDraft["user"], string][] = [
    ["name", "Name"],
    ["email", "Email"],
    ["role", "Current role / headline"],
    ["city", "City"],
    ["country", "Country"],
    ["education", "Education"],
  ];

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <p className="text-gray-600">
        This is what we read from your resume. Fix anything that&apos;s wrong, then confirm.{" "}
        <button type="button" onClick={onReupload} className="underline">
          Upload a different resume
        </button>
      </p>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">About you</h2>
        {userFields.map(([key, text]) => (
          <label key={key} className={label}>
            {text} *
            <input
              className={input}
              required
              type={key === "email" ? "email" : "text"}
              value={draft.user[key]}
              onChange={(e) => setUser(key, e.target.value)}
            />
          </label>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Experience</h2>
        {draft.experiences.map((exp, i) => (
          <fieldset key={i} className="flex flex-col gap-2 rounded border p-3">
            <div className="grid grid-cols-2 gap-2">
              <label className={label}>
                Company
                <input className={input} value={exp.company} onChange={(e) => setExp(i, "company", e.target.value)} />
              </label>
              <label className={label}>
                Role
                <input className={input} value={exp.role} onChange={(e) => setExp(i, "role", e.target.value)} />
              </label>
            </div>
            <label className={label}>
              What you did
              <textarea rows={4} className={input} value={exp.description} onChange={(e) => setExp(i, "description", e.target.value)} />
            </label>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, experiences: draft.experiences.filter((_, j) => j !== i) })}
              className="self-end text-sm text-red-600 underline"
            >
              Remove
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          onClick={() => setDraft({ ...draft, experiences: [...draft.experiences, emptyExperience()] })}
          className="self-start text-sm underline"
        >
          + Add experience
        </button>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Projects</h2>
        {draft.projects.map((proj, i) => (
          <fieldset key={i} className="flex flex-col gap-2 rounded border p-3">
            <div className="grid grid-cols-2 gap-2">
              <label className={label}>
                Project name
                <input className={input} value={proj.name} onChange={(e) => setProj(i, "name", e.target.value)} />
              </label>
              <label className={label}>
                Tech stack
                <input className={input} value={proj.techStack} onChange={(e) => setProj(i, "techStack", e.target.value)} />
              </label>
            </div>
            <label className={label}>
              Description
              <textarea rows={4} className={input} value={proj.description} onChange={(e) => setProj(i, "description", e.target.value)} />
            </label>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, projects: draft.projects.filter((_, j) => j !== i) })}
              className="self-end text-sm text-red-600 underline"
            >
              Remove
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          onClick={() => setDraft({ ...draft, projects: [...draft.projects, emptyProject()] })}
          className="self-start text-sm underline"
        >
          + Add project
        </button>
      </section>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={saving} className="rounded bg-black p-2 font-medium text-white disabled:opacity-50">
        {saving ? "Saving..." : "Confirm & save"}
      </button>
    </form>
  );
}
