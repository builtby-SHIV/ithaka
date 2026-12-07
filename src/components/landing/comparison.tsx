"use client";

import { useState, type ReactNode } from "react";

type Tone = "bad" | "good";

function Note({ tone, children }: { tone: Tone; children: ReactNode }) {
  const style = tone === "good" ? "bg-accent-soft text-accent-ink" : "bg-negative-soft text-negative";
  return (
    <span
      className={`ml-1.5 inline-block -translate-y-1 rotate-[-2deg] rounded-full px-2 py-0.5 align-middle text-[0.7188rem] font-semibold whitespace-nowrap shadow-[0_1px_2px_rgb(0_0_0/0.08)] ${style}`}
    >
      {children}
    </span>
  );
}

function Mark({ tone, note, children }: { tone: Tone; note: string; children: ReactNode }) {
  const style =
    tone === "good"
      ? "bg-positive-soft text-positive-ink"
      : "bg-negative-soft text-negative-ink decoration-negative/60 line-through";
  return (
    <>
      <mark className={`rounded-[3px] px-0.5 ${style}`}>{children}</mark>
      <Note tone={tone}>{note}</Note>
    </>
  );
}

const EMAILS = {
  typical: {
    to: "careers@tidewater.dev",
    subject: (
      <Mark tone="bad" note="Reads like spam">
        Exciting opportunity to contribute to Tidewater!
      </Mark>
    ),
    body: [
      <Mark key="a" tone="bad" note="No name">
        Dear Hiring Manager,
      </Mark>,
      <>
        <Mark tone="bad" note="Filler">
          I hope this email finds you well.
        </Mark>{" "}
        I am a{" "}
        <Mark tone="bad" note="Says nothing">
          highly motivated and passionate
        </Mark>{" "}
        software engineer with a strong interest in your innovative company.
      </>,
      <>
        I have experience in{" "}
        <Mark tone="bad" note="A list, no proof">
          various technologies including Go, Python, React and AWS
        </Mark>
        , and I thrive in fast-paced environments.
      </>,
      <>
        I would love to explore{" "}
        <Mark tone="bad" note="Vague ask">
          any opportunities that may be available
        </Mark>
        . Please find my resume attached.
      </>,
    ],
    sign: "Best regards,\nAlex",
  },
  ithaka: {
    to: "maya@tidewater.dev",
    subject: (
      <Mark tone="good" note="About their work">
        Storage engines, and Tidewater
      </Mark>
    ),
    body: [
      <Mark key="a" tone="good" note="The founder, by name">
        Hi Maya,
      </Mark>,
      <>
        I built{" "}
        <Mark tone="good" note="Your real project">
          Iron-Bank, a replicated key-value store in Go
        </Mark>{" "}
        with an LSM tree and skip lists. Keeping writes fast during compaction took most of my time, and it&apos;s{" "}
        <Mark tone="good" note="The link to them">
          close to what Tidewater&apos;s storage layer does
        </Mark>
        .
      </>,
      <>
        I&apos;m looking for a backend role at an early-stage startup.{" "}
        <Mark tone="good" note="One small ask">
          Would you be open to a 15-minute call next week?
        </Mark>
      </>,
    ],
    sign: "Alex",
  },
} as const;

type Version = keyof typeof EMAILS;

const TABS: { id: Version; label: string }[] = [
  { id: "typical", label: "Typical cold email" },
  { id: "ithaka", label: "Ithaka draft" },
];

const PROMISES = [
  "Only facts from your resume and their website.",
  "Nothing goes out until you send it.",
  "Regenerate with a note when one misses.",
];

function StrikeLine() {
  return (
    <svg
      viewBox="0 0 200 24"
      preserveAspectRatio="none"
      className="pointer-events-none absolute top-[52%] left-[-4%] h-[0.32em] w-[108%]"
      aria-hidden="true"
    >
      <path
        d="M2 16 C 40 6, 80 18, 120 9 S 180 6, 198 12"
        fill="none"
        stroke="var(--color-negative-bright)"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Comparison() {
  const [version, setVersion] = useState<Version>("ithaka");
  const email = EMAILS[version];

  return (
    <section
      aria-labelledby="compare"
      className="bg-[linear-gradient(180deg,var(--color-night-deep)_0%,var(--color-night)_100%)] text-cream"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-8 px-5 py-24 sm:px-8">
        <h2 id="compare" className="text-center font-serif text-[clamp(2rem,4.4vw,3rem)] leading-[1.05] text-balance text-white">
          Written from your work.{" "}
          <span className="text-white/45">
            Not from a{" "}
            <span className="relative inline-block">
              template
              <StrikeLine />
            </span>
            .
          </span>
        </h2>

        <div role="group" aria-label="Choose which email to show" className="flex rounded-full bg-white/10 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={version === t.id}
              onClick={() => setVersion(t.id)}
              className={`rounded-full px-4 py-1.5 text-[0.875rem] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                version === t.id ? "bg-white text-ink shadow-button-light" : "text-white/75 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <p className="flex items-center gap-2 text-[0.9375rem] text-white/80" aria-live="polite">
          <span
            className={`size-2 rounded-full ${version === "ithaka" ? "bg-positive-bright" : "bg-negative-bright"}`}
            aria-hidden="true"
          />
          {version === "ithaka" ? "How Ithaka writes it" : "What usually gets sent"}
        </p>

        <div className="w-full max-w-[860px] overflow-hidden rounded-2xl border border-transparent bg-white text-ink shadow-[0_30px_60px_-20px_rgb(0_0_0/0.5)]">
          <div className="flex items-center justify-between bg-chrome px-5 py-3 text-[0.875rem] text-ink-soft">
            <span>New message</span>
            <span className="flex gap-3 text-ink-faint" aria-hidden="true">
              <span>—</span>
              <span>×</span>
            </span>
          </div>
          <div key={version} className="rise-in flex flex-col px-5 sm:px-6">
            <div className="flex items-center gap-2 border-b border-line py-3 text-[0.875rem]">
              <span className="text-ink-faint">To</span>
              <span className="rounded-full border border-line px-2.5 py-0.5 text-ink-soft">{email.to}</span>
            </div>
            <div className="border-b border-line py-3 text-[0.9375rem] text-ink">{email.subject}</div>
            <div className="flex flex-col gap-4 py-5 text-[0.9375rem] leading-[1.85] text-ink-soft">
              {email.body.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              <p className="whitespace-pre-line text-ink-muted">{email.sign}</p>
            </div>
          </div>
        </div>

        <ul className="mt-2 flex w-full max-w-[860px] flex-col justify-between gap-3 border-t border-white/10 pt-6 text-[0.875rem] text-white/70 sm:flex-row">
          {PROMISES.map((p) => (
            <li key={p} className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-cream/60" aria-hidden="true" />
              {p}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
