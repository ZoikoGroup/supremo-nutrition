"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";

const COLOURS = ["#ff3d8b", "#ff5b1f", "#ffc21a", "#7ee03a", "#19c6ff"];

/** A one-off burst of brand-spectrum confetti. Deterministic per mount, skipped for reduced motion. */
export function Celebrate({ count = 70 }: { count?: number }) {
  const reduce = useReducedMotion();
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
        return {
          x: (r(1) - 0.5) * 1400,
          y: 300 + r(2) * 500,
          rot: (r(3) - 0.5) * 900,
          delay: r(4) * 0.35,
          w: 6 + r(5) * 8,
          round: r(6) > 0.6,
          colour: COLOURS[i % COLOURS.length],
        };
      }),
    [count],
  );
  if (reduce) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-24 z-10 flex justify-center">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute"
          style={{ width: b.w, height: b.round ? b.w : b.w * 0.45, background: b.colour, borderRadius: b.round ? 999 : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
          animate={{ x: b.x, y: [0, -260 - b.y * 0.3, b.y], opacity: [1, 1, 0], rotate: b.rot, scale: 1 }}
          transition={{ duration: 2.4, delay: b.delay, ease: [0.2, 0.7, 0.4, 1] }}
        />
      ))}
    </div>
  );
}
