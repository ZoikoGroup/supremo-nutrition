"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowUpRight, Search } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { formatPrice } from "@/lib/utils";

type Pick = { slug: string; name: string; image: string; price: number; category: string | null };
type Chip = { href: string; label: string };

const ease = [0.22, 1, 0.36, 1] as const;

export function NotFoundView({ picks, chips }: { picks: Pick[]; chips: Chip[] }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [q, setQ] = useState("");

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : "/shop");
  };

  return (
    <main className="noise relative flex min-h-screen flex-col overflow-hidden">
      {/* backdrop: glows, grid and a drifting "page not found" ribbon */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-10 size-[520px] rounded-full bg-flame/25 blur-[140px]" />
        <div className="absolute -right-40 bottom-0 size-[560px] rounded-full bg-cyan/20 blur-[150px]" />
        <div className="absolute left-1/2 top-1/3 size-[420px] -translate-x-1/2 rounded-full bg-berry/15 blur-[130px]" />
        <div className="nf-grid absolute inset-0" />
        <div className="absolute inset-x-0 bottom-24 -rotate-3 overflow-hidden border-y border-white/[0.06] bg-white/[0.02] py-3">
          <div className="nf-ribbon flex w-max gap-10 whitespace-nowrap font-display text-sm font-black uppercase tracking-[0.3em] text-white/15">
            {Array.from({ length: 2 }).map((_, k) => (
              <span key={k} className="flex gap-10">
                {Array.from({ length: 8 }).map((__, i) => (
                  <span key={i}>Page not found <span className="text-flame/40">✦</span></span>
                ))}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* top bar */}
      <header className="container-x relative flex h-20 items-center justify-between">
        <Link href="/" aria-label="Supremo Nutrition home">
          <Logo className="h-9" />
        </Link>
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm font-semibold text-mist transition-colors hover:border-white/30 hover:text-bone"
        >
          <ArrowLeft className="size-4" /> Go back
        </button>
      </header>

      <div className="container-x relative flex flex-1 flex-col items-center justify-center py-10 text-center">
        {/* 4 [jar] 4 */}
        <div className="flex items-center justify-center gap-2 sm:gap-6" aria-hidden>
          <motion.span
            initial={{ opacity: 0, x: -60, rotate: -8 }}
            animate={{ opacity: 1, x: 0, rotate: 0 }}
            transition={{ duration: 0.8, ease }}
            className="h-display spectrum-text text-[7.5rem] leading-none sm:text-[13rem] lg:text-[16rem]"
          >
            4
          </motion.span>

          <motion.div
            initial={{ opacity: 0, scale: 0.4, rotate: -30 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.9, delay: 0.15, ease }}
            className="relative size-[7.5rem] sm:size-[12rem] lg:size-[14.5rem]"
          >
            <span className="nf-ring absolute inset-0 rounded-full" />
            <span className="absolute inset-[6px] rounded-full bg-coal shadow-[inset_0_0_40px_rgba(0,0,0,.8)]" />
            <motion.div
              animate={reduce ? undefined : { y: [0, -12, 0], rotate: [-4, 4, -4] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-[14%]"
            >
              <Image src="/products/ultimate-creatine-powder-1.webp" alt="" fill sizes="240px" className="object-contain drop-shadow-[0_18px_30px_rgba(255,91,31,.35)]" priority />
            </motion.div>
            <motion.span
              animate={reduce ? undefined : { scaleX: [1, 0.8, 1], opacity: [0.5, 0.25, 0.5] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -bottom-6 left-1/2 h-3 w-3/4 -translate-x-1/2 rounded-[50%] bg-black/70 blur-md"
            />
          </motion.div>

          <motion.span
            initial={{ opacity: 0, x: 60, rotate: 8 }}
            animate={{ opacity: 1, x: 0, rotate: 0 }}
            transition={{ duration: 0.8, ease }}
            className="h-display spectrum-text text-[7.5rem] leading-none sm:text-[13rem] lg:text-[16rem]"
          >
            4
          </motion.span>
        </div>

        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.35, ease }} className="mt-8 max-w-2xl">
          <p className="eyebrow mb-3 justify-center">Error 404 · Page not found</p>
          <h1 className="h-display text-4xl sm:text-6xl">
            Missed the <span className="spectrum-text">rep.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-mist">
            This page has moved, sold out of existence, or never made it to the gym. Search the range or jump back in below.
          </p>

          <form onSubmit={search} role="search" className="group relative mx-auto mt-8 flex max-w-lg items-center rounded-full border border-white/10 bg-coal/80 p-1.5 backdrop-blur transition-colors focus-within:border-flame/60">
            <Search className="ml-4 size-5 shrink-0 text-smoke" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search creatine, BCAA, vitamins…"
              aria-label="Search products"
              className="h-11 min-w-0 flex-1 bg-transparent px-3 text-bone outline-none placeholder:text-smoke"
            />
            <button type="submit" className="h-11 shrink-0 rounded-full bg-flame px-5 text-xs font-bold uppercase tracking-[0.08em] text-night transition-colors hover:bg-flame-soft sm:px-7">
              Search
            </button>
          </form>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {chips.map((c, i) => (
              <motion.div key={c.href} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.05, ease }}>
                <Link href={c.href} className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-semibold text-mist transition-all hover:-translate-y-0.5 hover:border-flame/50 hover:text-bone">
                  {c.label}
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {picks.length > 0 && (
          <motion.section initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.6, ease }} className="mt-14 w-full max-w-4xl">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.25em] text-smoke">Or grab a bestseller</p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {picks.map((p) => (
                <Link
                  key={p.slug}
                  href={`/product/${p.slug}`}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-graphite/80 p-3 text-left backdrop-blur transition-all hover:-translate-y-1 hover:border-white/20"
                >
                  <div className="relative aspect-square overflow-hidden rounded-xl bg-iron">
                    <Image src={p.image} alt={p.name} fill sizes="200px" className="object-contain p-3 transition-transform duration-500 group-hover:scale-110" />
                  </div>
                  <p className="mt-3 line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-bone">{p.name}</p>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-sm font-bold text-flame">{formatPrice(p.price)}</span>
                    <ArrowUpRight className="size-4 text-smoke transition-colors group-hover:text-bone" />
                  </div>
                </Link>
              ))}
            </div>
          </motion.section>
        )}

        <p className="mt-12 text-sm text-smoke">
          Think something&apos;s broken?{" "}
          <Link href="/contact" className="font-semibold text-mist underline underline-offset-4 hover:text-bone">
            Let us know
          </Link>
        </p>
      </div>
    </main>
  );
}
