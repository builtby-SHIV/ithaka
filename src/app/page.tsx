import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAccount } from "@/lib/current-user";
import { ActivityStack } from "@/components/landing/activity-stack";
import { Comparison } from "@/components/landing/comparison";
import { DitherWordmark } from "@/components/landing/dither-wordmark";
import { Faq } from "@/components/landing/faq";
import { FeatureCards } from "@/components/landing/feature-cards";
import { SiteFooter } from "@/components/landing/site-footer";
import { Story } from "@/components/landing/story";
import { IslandScene } from "@/components/landing/island-scene";
import { Button } from "@/components/ui/button";

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" className="-mr-1 size-3.5" aria-hidden="true">
      <path
        d="M6 3.5L10.5 8 6 12.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function Home() {
  const current = await getCurrentAccount();
  if (current) redirect(current.profile ? "/dashboard" : "/onboarding");

  return (
    <div className="relative flex flex-col">
      <header className="absolute inset-x-0 top-0 z-10">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link
            href="/"
            className="rounded-sm text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <DitherWordmark text="Ithaka" color="#ffffff" height={30} cell={1.5} fade={0.62} mark className="block font-serif" />
            <span className="sr-only">Ithaka home</span>
          </Link>
          <nav className="flex items-center gap-1.5">
            <Button asChild variant="ghostOnDark" size="sm" className="px-2.5 sm:h-9 sm:px-3.5">
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild variant="glass" size="sm" className="px-2.5 sm:h-9 sm:px-3.5">
              <Link href="/login?mode=signup">Get started</Link>
            </Button>
          </nav>
        </div>
      </header>
      <main className="flex flex-col">
        <section className="relative isolate flex min-h-[max(640px,92svh)] flex-col overflow-clip pt-20">
          <IslandScene id="hero-scene" parallax className="absolute inset-0 -z-20 size-full" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgb(10_20_45/0.62)_0%,rgb(10_20_45/0.28)_45%,transparent_70%)]" />

          <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 pt-6 pb-16 sm:px-8 md:grid-cols-[1.15fr_1fr]">
            <div className="flex flex-col gap-5">
              <h1 className="max-w-[16ch] text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.06] font-normal tracking-[-0.02em] text-balance text-white">
                Ithaka finds the startups you fit, and the founder to email
              </h1>
              <p className="max-w-[44ch] text-[1.0625rem] leading-[1.55] text-pretty text-white/85">
                Upload your resume. Ithaka matches you to startups, finds each founder&apos;s real address and drafts the first
                message for you to send.
              </p>
              <div className="mt-1 flex flex-wrap gap-2.5">
                <Button asChild variant="light">
                  <Link href="/login?mode=signup">
                    Get started
                    <Chevron />
                  </Link>
                </Button>
                <Button asChild variant="ghostOnDark">
                  <a href="#how">See how it works</a>
                </Button>
              </div>
            </div>
            <div className="flex justify-center md:justify-end">
              <ActivityStack />
            </div>
          </div>
        </section>

        <div className="mx-auto flex w-full max-w-6xl flex-col gap-24 px-5 py-24 sm:px-8">
          <Story />

          <section aria-labelledby="how" className="flex flex-col gap-8">
            <div className="flex flex-col gap-2">
              <p className="text-[0.8125rem] font-medium tracking-[0.05em] text-ink-faint uppercase">How it works</p>
              <h2
                id="how"
                className="scroll-mt-8 max-w-[28ch] text-[clamp(1.5rem,2.8vw,2rem)] leading-[1.2] font-normal tracking-[-0.015em] text-balance"
              >
                From your resume to an email worth reading.
              </h2>
            </div>
            <FeatureCards />
          </section>
        </div>

        <Comparison />

        <div className="mx-auto flex w-full max-w-6xl flex-col gap-24 px-5 py-24 sm:px-8">
          <Faq />

          <section className="relative isolate flex flex-col items-start gap-6 overflow-clip rounded-[22px] p-8 sm:p-12">
            <IslandScene id="cta-scene" variant="day" className="absolute inset-0 -z-20 size-full" />
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgb(12_40_90/0.78)_0%,rgb(12_40_90/0.45)_50%,transparent_85%)]" />
            <p className="text-[0.8125rem] font-medium tracking-[0.05em] text-white/75 uppercase">Your next team is out there</p>
            <h2 className="max-w-[18ch] font-serif text-[clamp(2rem,4.2vw,3rem)] leading-[1.05] text-balance text-white">
              Before you email a founder, open Ithaka.
            </h2>
            <p className="max-w-[44ch] text-[1rem] leading-[1.6] text-pretty text-white/85">
              It tells you who fits, where to reach them and what to say. All that&apos;s left for you is to press Send.
            </p>
            <Button asChild variant="light">
              <Link href="/login?mode=signup">
                Get started
                <Chevron />
              </Link>
            </Button>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
