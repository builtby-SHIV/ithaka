"use client";

import { Fragment } from "react";
import { useSequence } from "./use-motion";

const panel = "w-full max-w-[340px] rounded-xl border border-transparent bg-white shadow-card";

const swap = "transition-[opacity,scale,filter] duration-300 ease-[cubic-bezier(0.2,0,0,1)]";
const swapHidden = "opacity-0 motion-safe:scale-25 motion-safe:blur-[4px]";
const swapShown = "opacity-100 scale-100 blur-0";

function ReplayButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Replay demo"
      className="-my-1 -me-1.5 grid size-7 shrink-0 place-items-center rounded-md text-ink-faint transition-[background-color,color,scale] duration-150 ease-out hover:bg-neutral-soft hover:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent active:scale-[0.96] motion-reduce:hidden"
    >
      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
        <path
          d="M2.75 8a5.25 5.25 0 1 0 1.6-3.77M2.75 2.75v2.5h2.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

const FIT_STYLE = {
  strong: "bg-positive-soft text-positive",
  good: "bg-caution-soft text-caution",
  weak: "bg-neutral-soft text-ink-muted",
} as const;

const MATCHES = [
  { rank: 1, name: "Tidewater", fit: "strong", why: "Your project Iron-Bank shares their storage engine work." },
  { rank: 2, name: "Lumen Robotics", fit: "good", why: "Your realtime game server matches their device sync." },
  { rank: 3, name: "Parcel", fit: "weak", why: "The overlap is limited to queues and background jobs." },
] as const;

const MATCH_STEPS = [1200, 500] as const;

export function LiveMatchPreview() {
  const { ref, step, run, play } = useSequence<HTMLDivElement>(MATCH_STEPS);
  const ranked = step >= 1;
  return (
    <div ref={ref} className={panel}>
      <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2 text-[0.75rem] text-ink-faint">
        <span>Your matches</span>
        <span className="flex items-center gap-2">
          <span className="tabular-nums">{step >= 2 ? "Updated just now" : ranked ? "Ranked by fit" : "Ranking startups…"}</span>
          <ReplayButton onClick={play} />
        </span>
      </div>
      <div className="mx-4 h-0.5 overflow-hidden rounded-full bg-neutral-soft">
        {run > 0 && !ranked && <div key={run} className="progress-run h-full bg-accent" />}
        {ranked && <div className="h-full bg-accent/30" />}
      </div>
      <ul key={run} className="divide-y divide-line">
        {MATCHES.map((r, i) => (
          <li
            key={r.name}
            className={`flex flex-col gap-1 px-4 py-2.5 ${ranked ? "rise-in" : "opacity-0"}`}
            style={ranked ? { animationDelay: `${i * 100}ms` } : undefined}
          >
            <span className="flex items-center gap-2 text-[0.8125rem]">
              <span className="tabular-nums text-ink-faint">#{r.rank}</span>
              <span className="font-medium text-ink">{r.name}</span>
              <span className={`ms-auto rounded px-1.5 py-0.5 text-[0.6875rem] font-medium ${FIT_STYLE[r.fit]}`}>
                {r.fit} fit
              </span>
            </span>
            <span className="text-[0.75rem] leading-snug text-ink-muted">{r.why}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
      <path
        d="M3.5 8.5l3 3 6-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
      <path d="M4.5 4.5l7 7m0-7l-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

const ADDRESSES = [
  { address: "maya.chen@tidewater.dev", note: "Mailbox does not exist", ok: false },
  { address: "m@tidewater.dev", note: "Mailbox does not exist", ok: false },
  { address: "maya@tidewater.dev", note: "Found in public commits", ok: true },
] as const;

const EMAIL_STEPS = [300, 700, 700, 700] as const;

export function LiveEmailPreview() {
  const { ref, step, play, done } = useSequence<HTMLDivElement>(EMAIL_STEPS);
  return (
    <div ref={ref} className={panel}>
      <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2 text-[0.75rem] text-ink-faint">
        <span>Maya Chen · Co-founder, Tidewater</span>
        <ReplayButton onClick={play} />
      </div>
      <ul className="divide-y divide-line">
        {ADDRESSES.map((r, i) => {
          const resolved = step >= i + 2;
          const checking = step === i + 1;
          const tone = !resolved
            ? "bg-neutral-soft text-ink-faint"
            : r.ok
              ? "bg-positive-soft text-positive"
              : "bg-negative-soft text-negative";
          return (
            <li key={r.address} className="flex items-center gap-2.5 px-4 py-2.5">
              <span
                className={`relative grid size-5 shrink-0 place-items-center rounded-full transition-colors duration-300 ${tone}`}
              >
                <span className={`absolute inset-0 grid place-items-center ${swap} ${resolved ? swapHidden : swapShown}`}>
                  <span
                    className={`size-3 rounded-full border-[1.5px] border-current ${checking ? "animate-spin border-t-transparent" : "opacity-40"}`}
                  />
                </span>
                <span className={`absolute inset-0 grid place-items-center ${swap} ${resolved ? swapShown : swapHidden}`}>
                  {r.ok ? <CheckIcon /> : <CrossIcon />}
                </span>
              </span>
              <span className="min-w-0">
                <span
                  className={`block text-[0.8125rem] transition-colors duration-300 ${
                    resolved && !r.ok ? "text-ink-faint line-through" : resolved ? "font-medium text-ink" : "text-ink-muted"
                  }`}
                >
                  {r.address}
                </span>
                <span className="block text-[0.7188rem] text-ink-muted">
                  {resolved ? `${r.ok ? "Verified" : "Rejected"} · ${r.note}` : checking ? "Checking mailbox…" : "Waiting"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-line px-4 py-2 text-[0.7188rem] text-ink-faint">
        {done ? "1 verified address · nothing was sent" : "No email is sent during a check"}
      </p>
    </div>
  );
}

const SUBJECT = "Storage engines, and Tidewater".split(" ");
const BODY = (
  "Hi Maya, I built Iron-Bank, a replicated key-value store in Go with an LSM tree and skip lists. Keeping writes fast " +
  "under compaction is the problem I spent most of it on, and it looks close to what Tidewater is building."
).split(" ");
const ASK = "Would you be open to a 15-minute call next week?".split(" ");
const WORDS = SUBJECT.length + BODY.length + ASK.length;
const DRAFT_STEPS = [400, ...Array.from({ length: WORDS - 1 }, () => 35)];

function Words({ words, offset, shown }: { words: readonly string[]; offset: number; shown: number }) {
  return words.map((w, i) => {
    const index = offset + i;
    return (
      <Fragment key={index}>
        {i > 0 && " "}
        <span className={`transition-opacity duration-150 ease-out ${index < shown ? "opacity-100" : "opacity-0"}`}>{w}</span>
        {index === shown - 1 && shown < WORDS && (
          <span className="relative">
            <span className="absolute start-0.5 top-[0.1em] h-[1.05em] w-px bg-accent" />
          </span>
        )}
      </Fragment>
    );
  });
}

export function LiveDraftPreview() {
  const { ref, step, play, done } = useSequence<HTMLDivElement>(DRAFT_STEPS);
  return (
    <div ref={ref} className={`${panel} flex flex-col`}>
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 pt-3 pb-2 text-[0.75rem] text-ink-faint">
        <span>
          To <span className="text-ink-muted">maya@tidewater.dev</span>
        </span>
        <span className="flex items-center gap-2">
          <span>{done ? "Draft ready" : step > 0 ? "Writing…" : ""}</span>
          <ReplayButton onClick={play} />
        </span>
      </div>
      <div className="flex flex-col gap-2 px-4 py-3">
        <p className="text-[0.8125rem] font-medium text-ink">
          <Words words={SUBJECT} offset={0} shown={step} />
        </p>
        <p className="text-[0.7812rem] leading-[1.55] text-ink-muted">
          <Words words={BODY} offset={SUBJECT.length} shown={step} />
        </p>
        <p className="text-[0.7812rem] leading-[1.55] text-ink-faint">
          <Words words={ASK} offset={SUBJECT.length + BODY.length} shown={step} />
        </p>
      </div>
      <div className="flex gap-2 border-t border-line px-4 py-2.5">
        <span className="rounded-md border border-line bg-canvas px-2 py-1 text-[0.7188rem] text-ink-muted shadow-button-light">
          Regenerate
        </span>
        <span
          className={`rounded-md px-2 py-1 text-[0.7188rem] transition-colors duration-300 ${done ? "bg-ink text-white" : "bg-neutral-soft text-ink-faint"}`}
        >
          Copy
        </span>
      </div>
    </div>
  );
}
