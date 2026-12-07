"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { SailMark } from "@/components/brand/sail-mark";
import { useInView, useReducedMotion } from "./use-motion";

const POOL = [
  { title: "Matched with Tidewater", body: "Your Go key-value store shares their storage problem." },
  { title: "Founder email verified", body: "maya@tidewater.dev, found in her public commits." },
  { title: "Draft ready for Maya", body: "92 words, written from your projects. Ready to edit." },
  { title: "Matched with Lumen Robotics", body: "Your realtime game server matches their device sync." },
  { title: "Founder email verified", body: "arjun@lumen.dev, confirmed by a mailbox check." },
  { title: "Draft ready for Arjun", body: "88 words, built around your game server. Ready to edit." },
] as const;

const VISIBLE = 3;
const INTERVAL = 3500;

type Item = { id: number; at: number };
type Feed = { tick: number; items: Item[]; leaving: { id: number; top: number } | null };

const INITIAL: Feed = {
  tick: VISIBLE - 1,
  items: Array.from({ length: VISIBLE }, (_, i) => ({ id: VISIBLE - 1 - i, at: VISIBLE - 1 - i })),
  leaving: null,
};

function ago(minutes: number) {
  return minutes === 0 ? "now" : `${minutes}m ago`;
}

function Card({ id, minutes }: { id: number; minutes: number }) {
  const e = POOL[id % POOL.length];
  return (
    <>
      <SailMark className="mt-0.5 size-7" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-[0.8438rem] font-medium text-ink">{e.title}</span>
          <span className="shrink-0 text-[0.6875rem] tabular-nums text-ink-faint">{ago(minutes)}</span>
        </span>
        <span className="block text-[0.7812rem] leading-snug text-ink-muted">{e.body}</span>
      </span>
    </>
  );
}

const card = "flex gap-3 rounded-[14px] border border-white/50 bg-white/70 px-3 py-2.5 shadow-glass backdrop-blur-md";

export function ActivityStack() {
  const [feed, setFeed] = useState(INITIAL);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  const { ref: viewRef, inView } = useInView<HTMLDivElement>(0.2);
  const listRef = useRef<HTMLOListElement>(null);
  const tops = useRef(new Map<number, number>());

  useEffect(() => {
    if (paused || reduced || !inView) return;
    const timer = window.setTimeout(() => {
      const list = listRef.current;
      if (!list) return;
      const measured = new Map<number, number>();
      list.querySelectorAll<HTMLElement>("[data-id]").forEach((el) => measured.set(Number(el.dataset.id), el.offsetTop));
      tops.current = measured;
      setFeed((f) => {
        const last = f.items[f.items.length - 1];
        const tick = f.tick + 1;
        return {
          tick,
          items: [{ id: tick, at: tick }, ...f.items.slice(0, VISIBLE - 1)],
          leaving: { id: last.id, top: measured.get(last.id) ?? 0 },
        };
      });
    }, INTERVAL);
    return () => window.clearTimeout(timer);
  }, [feed, paused, reduced, inView]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || tops.current.size === 0) return;
    list.querySelectorAll<HTMLElement>("[data-id]").forEach((el) => {
      const before = tops.current.get(Number(el.dataset.id));
      if (before === undefined) return;
      const delta = before - el.offsetTop;
      if (delta === 0) return;
      el.animate([{ translate: `0 ${delta}px` }, { translate: "0 0" }], {
        duration: 300,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
      });
    });
    tops.current = new Map();
  }, [feed]);

  const first = feed.tick === INITIAL.tick;

  return (
    <div ref={viewRef} className="relative w-full max-w-[300px]">
      <ol ref={listRef} className="relative flex w-full flex-col gap-2.5" aria-label="Example activity">
        {feed.items.map((item, i) => (
          <li
            key={item.id}
            data-id={item.id}
            className={`rise-in ${card}`}
            style={first ? { animationDelay: `${300 + i * 100}ms` } : undefined}
          >
            <Card id={item.id} minutes={(feed.tick - item.at) * 4} />
          </li>
        ))}
        {feed.leaving && (
          <li
            key={`leaving-${feed.leaving.id}`}
            aria-hidden="true"
            className={`leave pointer-events-none absolute inset-x-0 ${card}`}
            style={{ top: feed.leaving.top }}
          >
            <Card id={feed.leaving.id} minutes={VISIBLE * 4} />
          </li>
        )}
      </ol>
      {!reduced && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="rise-in absolute end-0 top-full mt-2.5 flex min-h-7 items-center gap-1.5 rounded-full border border-white/20 bg-night/70 px-2.5 text-[0.75rem] text-white shadow-glass backdrop-blur-md transition-[background-color,scale] duration-150 ease-out hover:bg-night/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.96]"
          style={{ animationDelay: "600ms" }}
        >
          <svg viewBox="0 0 12 12" className="size-2.5" aria-hidden="true">
            {paused ? <path d="M3 2l7 4-7 4z" fill="currentColor" /> : <path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor" />}
          </svg>
          {paused ? "Play activity" : "Pause activity"}
        </button>
      )}
    </div>
  );
}
