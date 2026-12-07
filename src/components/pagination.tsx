import Link from "next/link";
import { cn } from "@/lib/utils";

function pages(page: number, pageCount: number): (number | "gap")[] {
  const wanted = new Set(
    [1, pageCount, page - 1, page, page + 1].filter(
      (p) => p >= 1 && p <= pageCount,
    ),
  );
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

const item =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-[10px] px-2.5 text-[0.875rem] font-medium tabular-nums transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function Arrow({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path
        d={dir === "prev" ? "M10 3.5L5.5 8l4.5 4.5" : "M6 3.5L10.5 8 6 12.5"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Pagination({
  page,
  pageCount,
  href,
}: {
  page: number;
  pageCount: number;
  href: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  const edge = (dir: "prev" | "next") => {
    const target = dir === "prev" ? page - 1 : page + 1;
    const label = dir === "prev" ? "Previous" : "Next";
    const disabled = target < 1 || target > pageCount;
    const content = (
      <>
        {dir === "prev" && <Arrow dir="prev" />}
        <span className="max-sm:sr-only">{label}</span>
        {dir === "next" && <Arrow dir="next" />}
      </>
    );
    return disabled ? (
      <span className={cn(item, "gap-1 text-ink-faint")} aria-disabled="true">
        {content}
      </span>
    ) : (
      <Link
        href={href(target)}
        className={cn(item, "gap-1 text-ink hover:bg-neutral-soft")}
        aria-label={`${label} page`}
      >
        {content}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-2"
    >
      {edge("prev")}
      <ul className="flex items-center gap-1">
        {pages(page, pageCount).map((p, i) =>
          p === "gap" ? (
            <li
              key={`gap-${i}`}
              className="px-1 text-ink-faint"
              aria-hidden="true"
            >
              …
            </li>
          ) : (
            <li key={p}>
              <Link
                href={href(p)}
                aria-current={p === page ? "page" : undefined}
                aria-label={`Page ${p}`}
                className={cn(
                  item,
                  p === page
                    ? "bg-ink text-canvas"
                    : "text-ink-muted hover:bg-neutral-soft hover:text-ink",
                )}
              >
                {p}
              </Link>
            </li>
          ),
        )}
      </ul>
      {edge("next")}
    </nav>
  );
}
