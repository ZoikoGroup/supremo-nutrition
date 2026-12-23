"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Dumbbell, Moon, Sun, Timer, Zap } from "lucide-react";
import { ProductImage } from "@/components/ui/product-image";
import { Price } from "@/components/ui/misc";
import { cn, splitName } from "@/lib/utils";
import type { ProductCardData } from "@/lib/types";

export type DayStep = { key: string; time: string; label: string; body: string; color: string; product: ProductCardData };

const ICONS: Record<string, typeof Sun> = { morning: Sun, pre: Zap, intra: Timer, post: Dumbbell, night: Moon };

/** "Your training day": pick a moment of the day to see the formula that fits it. */
export function TrainingDay({ steps }: { steps: DayStep[] }) {
  const [active, setActive] = useState(0);
  if (steps.length === 0) return null;
  const step = steps[active];
  const [kicker, rest] = splitName(step.product.name);

  return (
    <section className="noise relative overflow-hidden border-y border-white/[0.06] bg-coal py-24">
      <motion.div aria-hidden className="absolute -right-40 top-1/2 size-[60vw] max-w-[820px] -translate-y-1/2 rounded-full blur-[140px]" animate={{ background: step.color, opacity: 0.16 }} transition={{ duration: 0.8 }} />
      <div className="container-x relative grid items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div>
          <p className="eyebrow mb-4 flex items-center gap-2"><span className="spectrum h-px w-8" />Stack your day</p>
          <h2 className="h-display text-5xl sm:text-6xl">From first rep <br />to <span className="spectrum-text">last light.</span></h2>
          <p className="mt-5 max-w-md text-mist">Every moment of a training day asks something different of your body. Here&apos;s how the range fits around it.</p>

          <ol className="relative mt-10 space-y-1" role="tablist" aria-label="Training day">
            <span aria-hidden className="absolute bottom-6 left-[27px] top-6 w-px bg-white/10" />
            {steps.map((s, k) => {
              const Icon = ICONS[s.key] ?? Zap;
              const on = k === active;
              return (
                <li key={s.key}>
                  <button
                    role="tab"
                    aria-selected={on}
                    onClick={() => setActive(k)}
                    onMouseEnter={() => setActive(k)}
                    className={cn("relative flex w-full items-center gap-5 rounded-2xl p-3 text-left transition-colors", on ? "bg-white/[0.05]" : "hover:bg-white/[0.025]")}
                  >
                    <span className="relative z-10 grid size-14 shrink-0 place-items-center rounded-2xl border transition-all duration-300" style={on ? { background: s.color, borderColor: s.color, color: "#0a0a0c" } : { background: "var(--color-night)", borderColor: "rgba(255,255,255,.1)", color: s.color }}>
                      <Icon className="size-6" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-[11px] uppercase tracking-[0.2em] text-smoke">{s.time}</span>
                      <span className={cn("block font-display text-lg font-extrabold uppercase transition-colors", on ? "text-bone" : "text-mist")}>{s.label}</span>
                    </span>
                    {on && <motion.span layoutId="day-dot" className="size-2 rounded-full" style={{ background: s.color }} />}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="relative" role="tabpanel" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div key={step.key} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
              <Link href={`/product/${step.product.slug}`} className="group block overflow-hidden rounded-[2rem] border border-white/[0.08] bg-night/60 backdrop-blur">
                <div className="relative grid aspect-[5/4] place-items-center overflow-hidden sm:aspect-[16/11]">
                  <div aria-hidden className="absolute inset-[12%] animate-[spin_30s_linear_infinite] rounded-full opacity-50 [background:conic-gradient(from_0deg,#ff3d8b,#ff5b1f,#ffc21a,#7ee03a,#19c6ff,#ff3d8b)] [mask:radial-gradient(circle,transparent_64%,#000_65%,#000_66%,transparent_67%)]" />
                  <div aria-hidden className="absolute inset-[25%] rounded-full blur-3xl" style={{ background: step.color, opacity: 0.35 }} />
                  <motion.div className="relative h-[82%] w-[70%]" initial={{ scale: 0.85, rotate: -6 }} animate={{ scale: 1, rotate: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                    <ProductImage src={step.product.image} alt={step.product.name} fill sizes="(min-width: 1024px) 40vw, 80vw" className="object-contain drop-shadow-[0_40px_50px_rgba(0,0,0,.75)] transition-transform duration-700 group-hover:scale-105" />
                  </motion.div>
                  <span className="glass absolute left-5 top-5 rounded-full px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: step.color }}>{step.time}</span>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-4 border-t border-white/[0.06] p-6 sm:p-8">
                  <div className="min-w-0 max-w-md">
                    <p className="text-sm text-mist">{step.body}</p>
                    <h3 className="mt-3 font-display text-2xl font-black uppercase leading-tight">
                      {kicker && <span className="mr-2 text-smoke">{kicker}</span>}
                      {rest}
                    </h3>
                  </div>
                  <div className="flex items-center gap-4">
                    <Price price={step.product.price} compareAt={step.product.compareAtPrice} size="lg" />
                    <span className="grid size-12 place-items-center rounded-full bg-bone text-night transition-transform group-hover:translate-x-1"><ArrowRight className="size-5" /></span>
                  </div>
                </div>
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
