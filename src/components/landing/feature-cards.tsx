import type { ReactNode } from "react";
import { LiveDraftPreview, LiveEmailPreview, LiveMatchPreview } from "./live-previews";

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-line bg-canvas px-2 py-1 text-[0.7188rem] font-medium leading-none text-ink-muted shadow-button-light">
      {children}
    </span>
  );
}

function Card({
  title,
  aside,
  body,
  chips,
  children,
}: {
  title: string;
  aside: string;
  body: string;
  chips: string[];
  children: ReactNode;
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-[18px] border border-transparent bg-surface shadow-card">
      <div className="flex flex-col gap-3 p-6 pb-5">
        <h3 className="text-[1.3125rem] font-medium leading-[1.2] tracking-[-0.01em] text-ink-soft">
          {title}
          <br />
          <span className="text-ink-faint">{aside}</span>
        </h3>
        <p className="max-w-[46ch] text-[0.875rem] leading-[1.6] text-ink-muted">{body}</p>
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <Chip key={c}>{c}</Chip>
          ))}
        </div>
      </div>
      <div className="mt-auto flex justify-center border-t border-line bg-canvas/60 px-5 py-7">{children}</div>
    </article>
  );
}

export function FeatureCards() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card
        title="Matched on what you've built."
        aside="Not on keywords alone."
        body="Ithaka reads the projects and roles on your resume and ranks startups by how close their work is to yours. Every match says why."
        chips={["Resume parsing", "Ranking", "Match reasons"]}
      >
        <LiveMatchPreview />
      </Card>
      <Card
        title="The founder's real address."
        aside="Checked before you write."
        body="Ithaka looks for the founder's address in public GitHub commits, then checks the mailbox exists without sending anything."
        chips={["GitHub lookup", "Mailbox check"]}
      >
        <LiveEmailPreview />
      </Card>
      <Card
        title="A first draft in your words."
        aside="Rewrite it until it sounds right."
        body="Drafts follow proven cold-email structures and use only facts from your profile. Regenerate with a note when one misses."
        chips={["Templates", "Regenerate"]}
      >
        <LiveDraftPreview />
      </Card>
    </div>
  );
}
