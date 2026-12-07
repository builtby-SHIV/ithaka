const QUESTIONS = [
  {
    q: "Is Ithaka a job board?",
    a: "No. It doesn't list jobs. It helps you reach founders directly at startups whose work is close to yours, whether or not they have posted a role.",
  },
  {
    q: "Where do the founder email addresses come from?",
    a: "From public sources: the founder's public GitHub commits, then common address patterns on the company's own domain. Each address is checked against the company's mail server before you see it, without sending anything.",
  },
  {
    q: "Does Ithaka send emails for me?",
    a: "Only when you ask it to. Connect Gmail and press Send on a draft you've read and edited. Ithaka shows who it's from and to, and sends only after you confirm. It goes out from your own Gmail, so replies come straight to you. You can also copy the draft and send it yourself.",
  },
  {
    q: "Will the draft make things up?",
    a: "Drafts only use facts from your resume and the startup's own website. When something is missing it gets left out rather than invented. If a draft misses, regenerate it with a note.",
  },
  {
    q: "How are startups matched to me?",
    a: "Ithaka compares your projects and roles with what each startup builds, once by meaning and once by shared topics, then combines the two rankings. Every match names the project of yours it is closest to and says why.",
  },
  {
    q: "What happens to my resume?",
    a: "It is read and analysed by open-source models running on Ithaka's own servers. It is not sent to an outside AI service.",
  },
];

function PlusIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-4 shrink-0 text-ink-faint transition-transform duration-200 ease-out group-open:rotate-45"
      aria-hidden="true"
    >
      <path
        d="M8 3v10M3 8h10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Faq() {
  return (
    <section
      aria-labelledby="faq"
      className="grid gap-10 md:grid-cols-[1fr_1.6fr]"
    >
      <div className="flex flex-col gap-2">
        <p className="text-[0.8125rem] font-medium tracking-[0.05em] text-ink-faint uppercase">
          FAQ
        </p>
        <h2
          id="faq"
          className="text-[clamp(1.6rem,3vw,2.1rem)] leading-[1.15] font-normal tracking-[-0.015em] text-balance"
        >
          Questions, answered.
        </h2>
      </div>
      <div className="flex flex-col border-t border-line">
        {QUESTIONS.map(({ q, a }) => (
          <details key={q} className="group border-b border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[1rem] text-ink [&::-webkit-details-marker]:hidden">
              {q}
              <PlusIcon />
            </summary>
            <p className="max-w-[60ch] pb-5 text-[0.9375rem] leading-[1.65] text-ink-muted">
              {a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
