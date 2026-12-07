import type { ReactNode } from "react";
import Link from "next/link";
import { SailMark } from "@/components/brand/sail-mark";

export function AppHeader({
  href = "/dashboard",
  label = "Ithaka",
  children,
}: {
  href?: string;
  label?: string;
  children?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href={href}
          className="flex items-center gap-2 rounded-md font-serif text-[1.375rem] leading-none text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <SailMark className="size-6" />
          {label}
        </Link>
        {children && <nav className="flex items-center gap-1">{children}</nav>}
      </div>
    </header>
  );
}

export function PageShell({ children, width = "max-w-3xl" }: { children: ReactNode; width?: string }) {
  return <main className={`mx-auto flex w-full ${width} flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10`}>{children}</main>;
}

export function PageTitle({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="text-[clamp(1.5rem,4vw,1.875rem)] leading-tight font-normal tracking-[-0.015em] text-balance text-ink">
          {title}
        </h1>
        {description && <div className="text-[0.9375rem] leading-normal text-pretty text-ink-muted">{description}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
