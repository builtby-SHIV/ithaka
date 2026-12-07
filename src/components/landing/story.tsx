import type { ReactNode } from "react";

const panel = "w-full max-w-[380px] rounded-xl border border-transparent bg-white shadow-card";

function PanelHeader({ children }: { children: ReactNode }) {
  return <div className="flex items-center justify-between px-4 pt-3 pb-2 text-[0.75rem] text-ink-faint">{children}</div>;
}

function Check() {
  return (
    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-positive-soft text-positive">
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
    </span>
  );
}

function Question() {
  return (
    <span
      className="grid size-5 shrink-0 place-items-center rounded-full bg-neutral-soft text-[0.6875rem] font-medium text-ink-faint"
      aria-hidden="true"
    >
      ?
    </span>
  );
}

function ApplicationsPanel() {
  const rows = [
    {
      role: "Backend Engineer",
      where: "Series B fintech",
      when: "Applied 24 days ago",
      status: "No response",
    },
    {
      role: "Software Engineer",
      where: "AI startup",
      when: "Applied 19 days ago",
      status: "No response",
    },
    {
      role: "SDE I",
      where: "Large tech company",
      when: "Applied 16 days ago",
      status: "Automated rejection",
    },
    {
      role: "Founding Engineer",
      where: "Seed startup",
      when: "Applied 11 days ago",
      status: "No response",
    },
  ];
  return (
    <div className={panel}>
      <PanelHeader>
        <span>Your applications</span>
        <span className="tabular-nums">0 replies</span>
      </PanelHeader>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.role} className="flex items-center gap-3 px-4 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block text-[0.8125rem] text-ink-soft">
                {r.role} <span className="text-ink-faint">· {r.where}</span>
              </span>
              <span className="block text-[0.7188rem] text-ink-faint">{r.when}</span>
            </span>
            <span className="shrink-0 rounded bg-neutral-soft px-1.5 py-0.5 text-[0.6875rem] text-ink-muted">{r.status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const QUESTIONS = ["Which startup?", "Which address?", "What do I say?"];

function GuessesPanel() {
  const guesses = [
    "Dozens of tabs, no idea where you'd actually fit",
    "founder@ · first.last@ · hello@ · bounced",
    "“Hi, I came across your company and I'm really passionate…”",
  ];
  return (
    <div className={panel}>
      <PanelHeader>
        <span>Emailing a founder, on your own</span>
      </PanelHeader>
      <ul className="divide-y divide-line">
        {QUESTIONS.map((q, i) => (
          <li key={q} className="flex items-start gap-2.5 px-4 py-2.5">
            <Question />
            <span className="min-w-0">
              <span className="block text-[0.8125rem] font-medium text-ink-soft">{q}</span>
              <span className="block text-[0.75rem] leading-snug text-ink-faint">{guesses[i]}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AnswersPanel() {
  const answers = [
    "Tidewater · strong fit with your storage engine project",
    "maya@tidewater.dev · mailbox verified",
    "A 92-word draft that opens with your work",
  ];
  return (
    <div className={panel}>
      <PanelHeader>
        <span>Emailing a founder, with Ithaka</span>
      </PanelHeader>
      <ul className="divide-y divide-line">
        {QUESTIONS.map((q, i) => (
          <li key={q} className="flex items-start gap-2.5 px-4 py-2.5">
            <Check />
            <span className="min-w-0">
              <span className="block text-[0.8125rem] font-medium text-ink">{q}</span>
              <span className="block text-[0.75rem] leading-snug text-ink-muted">{answers[i]}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InboxPanel() {
  const rows = [
    { from: "Billing", subject: "Your invoice is ready", mine: false },
    { from: "You", subject: "Storage engines, and Tidewater", mine: true },
    { from: "Team standup", subject: "Notes from Tuesday", mine: false },
    { from: "Infra weekly", subject: "This week in databases", mine: false },
  ];
  return (
    <div className={panel}>
      <PanelHeader>
        <span>Maya&apos;s inbox</span>
        <span>Today</span>
      </PanelHeader>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.subject} className={`flex items-center gap-3 px-4 py-2.5 ${r.mine ? "bg-accent-soft/50" : ""}`}>
            <span className={`size-1.5 shrink-0 rounded-full ${r.mine ? "bg-accent" : "bg-transparent"}`} aria-hidden="true" />
            <span className={`w-24 shrink-0 text-[0.8125rem] ${r.mine ? "font-semibold text-ink" : "text-ink-faint"}`}>
              {r.from}
            </span>
            <span className={`min-w-0 text-[0.8125rem] ${r.mine ? "font-medium text-ink" : "text-ink-faint"}`}>{r.subject}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const CHAPTERS = [
  {
    label: "The problem",
    title: "You apply. You wait.",
    aside: "You never hear back.",
    body: "A job board turns you into one row among hundreds. Your best work sits on page two of a resume a filter skims for keywords, and the startups you'd love to join never see it.",
    visual: <ApplicationsPanel />,
  },
  {
    label: "The way around it",
    title: "Founders read their own email.",
    aside: "Getting into it is the hard part.",
    body: "Writing to the founder skips the queue. First you have to work out which startups are worth it, guess an address that won't bounce and find something better to say than how passionate you are. Most people stop at the blank email.",
    visual: <GuessesPanel />,
  },
  {
    label: "Where Ithaka comes in",
    title: "Ithaka does everything before Send.",
    aside: "Who to write to, where, and what to say.",
    body: "It reads what you've built, finds startups doing the same kind of work, checks the founder's real address and drafts an email that leads with your work. You read it, change what you like and send it yourself.",
    visual: <AnswersPanel />,
  },
  {
    label: "What you get",
    title: "You stop being a row in a tracker.",
    aside: "You become a name in a founder's inbox.",
    body: "Fewer emails, each to someone who can actually say yes, each about something you built that matters to them. And whenever you're ready for the next one, you know who it's for.",
    visual: <InboxPanel />,
  },
];

export function Story() {
  return (
    <section aria-labelledby="why" className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <p className="text-[0.8125rem] font-medium tracking-[0.05em] text-ink-faint uppercase">Why Ithaka</p>
        <h2
          id="why"
          className="max-w-[30ch] text-[clamp(1.6rem,3.2vw,2.15rem)] leading-[1.18] font-normal tracking-[-0.015em] text-balance"
        >
          Sending a cold email is easy.
          <span className="text-ink-faint"> Knowing who to write to, at which address, and what to say is the hard part.</span>
        </h2>
      </div>

      <ol className="flex flex-col">
        {CHAPTERS.map((c, i) => (
          <li
            key={c.label}
            className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 border-t border-line py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12"
          >
            <div className="flex flex-col gap-3">
              <p className="flex items-center gap-2 text-[0.8125rem] text-ink-faint">
                <span className="grid size-6 place-items-center rounded-full border border-line bg-surface text-[0.7188rem] tabular-nums text-ink-muted">
                  {i + 1}
                </span>
                {c.label}
              </p>
              <h3 className="text-[clamp(1.35rem,2.4vw,1.65rem)] leading-[1.2] font-normal tracking-[-0.012em] text-balance text-ink">
                {c.title}
                <br />
                <span className="text-ink-faint">{c.aside}</span>
              </h3>
              <p className="max-w-[48ch] text-[0.9375rem] leading-[1.65] text-pretty text-ink-muted">{c.body}</p>
            </div>
            <div className="flex justify-center md:justify-end">{c.visual}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
