"use client";

import { useEffect, useRef } from "react";

const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

const PROBE_SIZE = 200;

const SAIL_PATH = "M10.5 1v12.5h7.5zM9.2 4v9.5H3zM1 15h18l-2.2 3H3.2z";
const SAIL_BOX = 20;
const MARK = 0.85;
const MARK_GAP = 0.16;

type Props = {
  text: string;
  color: string;
  className?: string;
  height?: number;
  cell?: number;
  fade?: number;
  mark?: boolean;
};

export function DitherWordmark({ text, color, className, height, cell: fixedCell, fade = 0.78, mark = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    let frame = 0;
    let cancelled = false;

    const draw = () => {
      const width = parent.clientWidth;
      if (!width && !height) return;
      const family = getComputedStyle(canvas).fontFamily;
      const cell = fixedCell ?? (width < 640 ? 3 : 4);

      const probe = document.createElement("canvas").getContext("2d");
      if (!probe) return;
      probe.font = `400 ${PROBE_SIZE}px ${family}`;
      const m = probe.measureText(text);
      const textWidth = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const textHeight = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      const lead = mark ? (MARK + MARK_GAP) * m.actualBoundingBoxAscent : 0;
      const scale = height ? Math.floor(height / cell) / textHeight : Math.floor(width / cell) / (textWidth + lead);
      const inkWidth = (textWidth + lead) * scale;
      const cols = Math.ceil(inkWidth);
      const inset = (cols - inkWidth) / 2;
      const ascent = m.actualBoundingBoxAscent * scale;
      const rows = Math.ceil(ascent + m.actualBoundingBoxDescent * scale) + 1;

      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const ctx = off.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.font = `400 ${PROBE_SIZE * scale}px ${family}`;
      ctx.fillStyle = "#fff";
      ctx.fillText(text, inset + (m.actualBoundingBoxLeft + lead) * scale, ascent);
      if (mark) {
        const size = MARK * ascent;
        ctx.save();
        ctx.translate(inset, 0);
        ctx.scale(size / SAIL_BOX, size / SAIL_BOX);
        ctx.fill(new Path2D(SAIL_PATH));
        ctx.restore();
      }
      const alpha = ctx.getImageData(0, 0, cols, rows).data;

      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(cols * cell * dpr);
      canvas.height = Math.round(rows * cell * dpr);
      canvas.style.width = `${cols * cell}px`;
      canvas.style.height = `${rows * cell}px`;
      const out = canvas.getContext("2d");
      if (!out) return;
      out.setTransform(dpr, 0, 0, dpr, 0, 0);
      out.clearRect(0, 0, cols * cell, rows * cell);
      out.fillStyle = color;

      for (let y = 0; y < rows; y++) {
        const shade = 1 - fade * (y / rows) ** 1.4;
        for (let x = 0; x < cols; x++) {
          const a = alpha[(y * cols + x) * 4 + 3] / 255;
          if (a === 0) continue;
          if (a * shade > (BAYER[y % 8][x % 8] + 0.5) / 64) out.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };

    const family = getComputedStyle(canvas).fontFamily;
    document.fonts.load(`400 ${PROBE_SIZE}px ${family}`).finally(() => {
      if (!cancelled) schedule();
    });
    const observer = new ResizeObserver(schedule);
    observer.observe(parent);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [text, color, height, fixedCell, fade, mark]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
