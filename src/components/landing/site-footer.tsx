import Link from "next/link";
import { DitherWordmark } from "./dither-wordmark";
import { IslandScene } from "./island-scene";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Why Ithaka", href: "#why" },
      { label: "How it works", href: "#how" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Get started", href: "/login?mode=signup" },
      { label: "Log in", href: "/login" },
    ],
  },
];

const CREAM = "#f4e6d2";

export function SiteFooter() {
  return (
    <footer className="relative isolate overflow-clip bg-[linear-gradient(180deg,var(--color-night)_0%,var(--color-night-deep)_100%)] text-cream">
      <IslandScene id="footer-scene" variant="night" className="absolute inset-0 -z-20 size-full" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(5_11_31/0.55)_0%,rgb(5_11_31/0.15)_45%,rgb(5_11_31/0.45)_75%,rgb(5_11_31/0.85)_100%)]" />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-5 pt-14 pb-10 sm:gap-16 sm:px-8 sm:pt-16">
        <div className="flex justify-center">
          <DitherWordmark text="Ithaka" color={CREAM} cell={3} fade={0.45} className="block font-serif" />
          <span className="sr-only">Ithaka</span>
        </div>

        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="flex flex-col gap-3">
            <p className="font-mono text-[0.75rem] tracking-[0.06em] text-cream/80 uppercase">
              © {new Date().getFullYear()} Ithaka
            </p>
            <p className="max-w-[30ch] text-[1.0625rem] leading-[1.4] text-cream">Before you email a founder, open Ithaka.</p>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
              <p className="font-mono text-[0.75rem] tracking-[0.06em] text-cream/75 uppercase">{col.title}</p>
              <ul className="flex flex-col gap-2">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.href.startsWith("#") ? (
                      <a href={l.href} className="text-[1.0625rem] text-cream underline-offset-4 hover:underline">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="text-[1.0625rem] text-cream underline-offset-4 hover:underline">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
    </footer>
  );
}
