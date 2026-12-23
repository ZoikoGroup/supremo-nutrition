"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowRight, ArrowUpRight, Leaf, ShieldCheck, Truck } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { ProductImage } from "@/components/ui/product-image";
import type { Banner } from "@/lib/types";

const DURATION = 7000;
const ease = [0.22, 1, 0.36, 1] as const;
const FALLBACK_PHOTO = "/lifestyle/athlete-hero.webp";
/** Average width of an uppercase glyph in the display face, in em — used to fit each line to the column. */
const GLYPH_EM = 0.76;

/** Splits a headline into exactly two lines: after the first comma, otherwise at the most balanced word break. */
function twoLines(title: string): [string, string] {
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return [title, ""];
  const comma = words.findIndex((w) => w.endsWith(","));
  if (comma >= 0 && comma < words.length - 1) return [words.slice(0, comma + 1).join(" "), words.slice(comma + 1).join(" ")];
  let best = 1;
  let bestLen = Infinity;
  for (let k = 1; k < words.length; k++) {
    const len = Math.max(words.slice(0, k).join(" ").length, words.slice(k).join(" ").length);
    if (len < bestLen || (len === bestLen && words.slice(0, k).join(" ").length >= words.slice(k).join(" ").length)) {
      best = k;
      bestLen = len;
    }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

const TRUST = [
  { Icon: ShieldCheck, title: "HACCP certified", sub: "GMP manufacturing", color: "#7ee03a" },
  { Icon: Leaf, title: "Non-GMO", sub: "Clean, vegan-friendly", color: "#19c6ff" },
  { Icon: Truck, title: "Same-day dispatch", sub: "Order before 1pm", color: "#ffc21a" },
];

/**
 * Editorial athlete hero. Each HERO banner (admin → Banners) supplies the copy, a cut-out product
 * shot and a lifestyle photograph; the slides rotate with a product-thumbnail selector.
 */
export function Hero({ slides, stats }: { slides: Banner[]; stats: { value: string; label: string }[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const slide = slides[i];
  const accent = slide?.accent ?? "#ff5b1f";

  const next = useCallback(() => setI((v) => (v + 1) % slides.length), [slides.length]);
  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setTimeout(next, DURATION);
    return () => clearTimeout(t);
  }, [i, paused, next, slides.length]);

  // pointer parallax + scroll drift
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const posterX = useTransform(sx, (v) => v * -10);
  const posterY = useTransform(sy, (v) => v * -8);
  const jarX = useTransform(sx, (v) => v * 36);
  const jarY = useTransform(sy, (v) => v * 26);
  const jarR = useTransform(sx, (v) => v * 7);
  const wordX = useTransform(sx, (v) => v * 40);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const drift = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const fade = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);

  if (!slide) return null;
  const lines = twoLines(slide.title);
  // size every slide from the longest line in the whole carousel, so the type never jumps between slides
  const longest = Math.max(...slides.flatMap((s) => twoLines(s.title)).map((l) => l.length));
  const photo = slide.photo || FALLBACK_PHOTO;

  return (
    <section
      ref={ref}
      className="noise relative isolate overflow-hidden bg-night"
      onMouseMove={(e) => {
        if (reduce) return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        mx.set(0);
        my.set(0);
      }}
    >
      {/* ── backdrop: accent wash, fine grid, giant outlined word ── */}
      <motion.div
        aria-hidden
        className="absolute inset-0 -z-20"
        animate={{
          background: `radial-gradient(55% 70% at 78% 45%, ${accent}38 0%, transparent 62%), radial-gradient(40% 50% at 8% 100%, ${accent}1f 0%, transparent 70%)`,
        }}
        transition={{ duration: 1.2 }}
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-20 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(70%_70%_at_60%_40%,#000,transparent)]"
      />
      <motion.p
        aria-hidden
        style={{ x: wordX }}
        className="pointer-events-none absolute -bottom-[0.18em] left-1/2 -z-10 hidden -translate-x-1/2 select-none whitespace-nowrap font-display text-[19vw] font-black uppercase leading-none text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.07)] lg:block"
      >
        Supremo
      </motion.p>

      <motion.div style={{ opacity: fade }} className="container-x grid items-center gap-x-10 gap-y-8 pb-8 pt-6 lg:min-h-[calc(100svh-9rem)] lg:grid-cols-12 lg:py-10">
        {/* ── poster: lifestyle photo + floating product ── */}
        <motion.div style={{ y: drift }} className="relative lg:order-2 lg:col-span-6 xl:col-span-6">
          <div className="relative mx-auto w-full max-w-[540px] lg:mr-0 lg:ml-auto">
            {/* layered frames behind the poster */}
            <motion.div
              aria-hidden
              className="absolute inset-0 rounded-[2.5rem] border"
              animate={{ borderColor: `${accent}66`, rotate: 4, x: 18, y: 14 }}
              transition={{ duration: 1, ease }}
            />
            <div aria-hidden className="absolute -inset-6 -z-10 rounded-[3rem] blur-3xl [background:conic-gradient(from_140deg,#ff3d8b,#ff5b1f,#ffc21a,#7ee03a,#19c6ff,#ff3d8b)]" style={{ opacity: 0.18 }} />

            <motion.div
              style={{ x: posterX, y: posterY }}
              className="relative aspect-[4/5] max-h-[52svh] w-full overflow-hidden rounded-[2.5rem] border border-white/10 bg-coal shadow-[0_60px_120px_-30px_rgba(0,0,0,.9)] sm:max-h-none lg:max-h-[min(72svh,680px)]"
            >
              <AnimatePresence initial={false}>
                <motion.div
                  key={photo}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 1.12 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.1, ease }}
                >
                  <Image src={photo} alt="" fill priority={i === 0} sizes="(min-width: 1024px) 540px, 92vw" className="object-cover object-[62%_center]" />
                </motion.div>
              </AnimatePresence>
              {/* colour grade + legibility */}
              <motion.div aria-hidden className="absolute inset-0 mix-blend-soft-light" animate={{ background: `linear-gradient(160deg, transparent 30%, ${accent} 120%)` }} transition={{ duration: 1 }} />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night via-night/10 to-transparent" />

              <AnimatePresence mode="wait">
                <motion.span
                  key={slide.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4 }}
                  className="glass absolute left-4 top-4 flex items-center gap-2 rounded-full px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.2em] sm:left-5 sm:top-5"
                >
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full opacity-75" style={{ background: accent }} />
                    <span className="relative inline-flex size-2 rounded-full" style={{ background: accent }} />
                  </span>
                  {slide.eyebrow}
                </motion.span>
              </AnimatePresence>

              {slide.ctaHref && (
                <Link
                  href={slide.ctaHref}
                  className="glass absolute bottom-4 right-4 grid size-14 place-items-center rounded-full transition-transform duration-300 hover:rotate-45 hover:scale-110 sm:bottom-5 sm:right-5 sm:size-16"
                  aria-label={slide.ctaLabel ?? "Shop now"}
                >
                  <ArrowUpRight className="size-6" style={{ color: accent }} />
                </Link>
              )}
            </motion.div>

            {/* product, breaking out of the frame */}
            <div className="pointer-events-none absolute -bottom-6 -left-2 w-[44%] sm:-left-8 lg:-bottom-12 lg:-left-[22%] lg:w-[56%]">
              <div className="relative aspect-square">
                <motion.div aria-hidden className="absolute inset-[18%] rounded-full blur-3xl" animate={{ background: accent, opacity: 0.55 }} transition={{ duration: 1 }} />
                <div aria-hidden className="absolute inset-[8%] animate-[spin_26s_linear_infinite] rounded-full opacity-80 [background:conic-gradient(from_0deg,#ff3d8b,#ff5b1f,#ffc21a,#7ee03a,#19c6ff,#ff3d8b)] [mask:radial-gradient(circle,transparent_64%,#000_65%,#000_66.5%,transparent_67.5%)]" />
                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={slide.id}
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 0.7, y: 70, rotate: -14 }}
                    animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                    exit={{ opacity: 0, scale: 1.1, y: -50, rotate: 8, filter: "blur(10px)" }}
                    transition={{ duration: 0.9, ease }}
                  >
                    <motion.div style={{ x: jarX, y: jarY, rotate: jarR }} className={reduce ? "relative size-full" : "relative size-full animate-float"}>
                      <ProductImage src={slide.image} alt={slide.title} fill priority={i === 0} sizes="(min-width: 1024px) 280px, 44vw" className="p-[10%] drop-shadow-[0_40px_50px_rgba(0,0,0,.85)]" />
                    </motion.div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* floating certification chip */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.9, duration: 0.6, ease }}
              className="glass absolute -right-3 top-[38%] hidden items-center gap-3 rounded-2xl px-4 py-3 shadow-2xl sm:flex xl:-right-8"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-volt/15 text-volt"><ShieldCheck className="size-5" /></span>
              <span className="text-xs leading-tight">
                <b className="block font-display text-sm font-extrabold uppercase">Lab-grade quality</b>
                <span className="text-smoke">HACCP · GMP · ISO</span>
              </span>
            </motion.div>
          </div>
        </motion.div>

        {/* ── copy ── */}
        <div className="@container relative z-10 min-w-0 lg:order-1 lg:col-span-6">
          <AnimatePresence mode="wait">
            <motion.div key={slide.id} exit={{ opacity: 0, y: -20, filter: "blur(8px)" }} transition={{ duration: 0.35 }}>
              <motion.p
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, ease }}
                className="eyebrow mb-5 flex items-center gap-3"
                style={{ color: accent }}
              >
                <span className="h-px w-10" style={{ background: accent }} />
                {slide.eyebrow}
                <span className="font-mono text-smoke">
                  · {String(i + 1).padStart(2, "0")}/{String(slides.length).padStart(2, "0")}
                </span>
              </motion.p>
              <h1
                aria-label={slide.title}
                className="h-display leading-[0.9] [--hmax:4.5rem] sm:[--hmax:5.5rem] lg:[--hmax:7rem]"
                style={{ fontSize: `min(var(--hmax), ${(100 / (longest * GLYPH_EM)).toFixed(2)}cqi)` }}
              >
                {lines.filter(Boolean).map((line, k) => (
                  <span key={k} aria-hidden className="block overflow-hidden whitespace-nowrap pb-[0.06em]">
                    <motion.span
                      className={`inline-block ${k === 1 ? "spectrum-text" : ""}`}
                      initial={{ y: "105%" }}
                      animate={{ y: 0 }}
                      transition={{ duration: 0.9, ease, delay: 0.08 + k * 0.12 }}
                    >
                      {line}
                    </motion.span>
                  </span>
                ))}
              </h1>
              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease, delay: 0.4 }}
                className="mt-5 max-w-lg text-base leading-relaxed text-mist sm:text-lg"
              >
                {slide.subtitle}
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease, delay: 0.52 }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                {slide.ctaHref && (
                  <ButtonLink href={slide.ctaHref} size="lg">
                    {slide.ctaLabel ?? "Shop now"} <ArrowRight className="size-4" />
                  </ButtonLink>
                )}
                <ButtonLink href="/shop" size="lg" variant="outline" className="backdrop-blur-md">
                  Shop all
                </ButtonLink>
              </motion.div>
            </motion.div>
          </AnimatePresence>

          <ul className="mt-9 hidden gap-5 sm:flex">
            {TRUST.map(({ Icon, title, sub, color }) => (
              <li key={title} className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl" style={{ background: `${color}1a`, color }}>
                  <Icon className="size-[18px]" />
                </span>
                <span className="text-xs leading-tight">
                  <b className="block font-display text-[13px] font-extrabold uppercase">{title}</b>
                  <span className="text-smoke">{sub}</span>
                </span>
              </li>
            ))}
          </ul>

          {/* slide selector */}
          {slides.length > 1 && (
            <div className="-mx-1 mt-9 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Featured ranges">
              {slides.map((s, k) => {
                const on = k === i;
                const c = s.accent ?? "#ff5b1f";
                return (
                  <button
                    key={s.id}
                    role="tab"
                    aria-selected={on}
                    onClick={() => setI(k)}
                    className={`group relative flex min-w-[140px] flex-1 items-center gap-2.5 overflow-hidden rounded-2xl border p-2 pr-3 text-left transition-colors ${on ? "border-white/20 bg-white/[0.07]" : "border-white/[0.07] bg-white/[0.02] hover:border-white/15"}`}
                  >
                    <span className="relative size-11 shrink-0 overflow-hidden rounded-xl" style={{ background: `${c}22` }}>
                      <ProductImage src={s.image} alt="" fill sizes="44px" className="p-1 transition-transform duration-500 group-hover:scale-110" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-mono text-[9px] uppercase tracking-[0.2em]" style={{ color: on ? c : undefined }}>0{k + 1}</span>
                      <span className={`line-clamp-2 block text-[12px] font-semibold leading-tight ${on ? "text-bone" : "text-mist"}`}>{s.eyebrow}</span>
                    </span>
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-white/5">
                      {on && (
                        <motion.span
                          key={`${s.id}-${paused}`}
                          className="absolute inset-y-0 left-0"
                          style={{ background: c }}
                          initial={{ width: paused ? "100%" : "0%" }}
                          animate={{ width: "100%" }}
                          transition={{ duration: paused ? 0 : DURATION / 1000, ease: "linear" }}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>

      {/* stats */}
      <div className="relative border-y border-white/10 bg-coal/70 backdrop-blur-xl">
        <div className="container-x grid grid-cols-2 divide-white/10 md:grid-cols-4 md:divide-x">
          {stats.map((s, k) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + k * 0.08 }} className="flex items-center gap-3 px-2 py-5 md:justify-center md:px-6">
              <span className="font-display text-2xl font-black uppercase sm:text-3xl" style={{ fontStretch: "80%" }}>{s.value}</span>
              <span className="text-xs leading-tight text-smoke">{s.label}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
