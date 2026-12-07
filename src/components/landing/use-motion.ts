"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

export function useInView<T extends Element>(threshold = 0.4) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => setInView(entries.some((e) => e.isIntersecting)), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, inView };
}

export function useSequence<T extends Element>(delays: readonly number[]) {
  const ref = useRef<T>(null);
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const timers = useRef<number[]>([]);
  const schedule = useRef(delays);
  const total = delays.length;

  const play = useCallback(() => {
    timers.current.splice(0).forEach((t) => window.clearTimeout(t));
    setRun((r) => r + 1);
    if (window.matchMedia(QUERY).matches) {
      setStep(total);
      return;
    }
    setStep(0);
    let at = 0;
    schedule.current.forEach((d, i) => {
      at += d;
      timers.current.push(window.setTimeout(() => setStep(i + 1), at));
    });
  }, [total]);

  useEffect(() => {
    const el = ref.current;
    const pending = timers.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        play();
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      pending.splice(0).forEach((t) => window.clearTimeout(t));
    };
  }, [play]);

  return { ref, step, total, run, play, done: step >= total };
}
