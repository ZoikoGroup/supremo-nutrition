"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, ArrowUpRight, BookOpen, Check, Copy, Gift, Percent, Sparkles, Truck } from "lucide-react";
import { toast } from "sonner";
import { ProductImage } from "@/components/ui/product-image";
import { accentFor } from "@/lib/accents";
import type { MenuCollection, NavMenus } from "@/lib/queries";
import type { Offer, ProductCardData } from "@/lib/types";
import { cn, formatPrice, splitName } from "@/lib/utils";
import { useCart } from "@/store/cart";

export type MenuKey = "shop" | MenuCollection["key"] | "offers";

const ease = [0.22, 1, 0.36, 1] as const;

/** Copy, imagery and colour for each collection menu. Product data comes from the API. */
const LOOK: Record<MenuCollection["key"], { eyebrow: string; title: React.ReactNode; body: string; image: string; position: string; accent: string; picks: string; cta: string }> = {
  performance: {
    eyebrow: "Sports performance",
    title: <>Train harder.<br />Recover <span className="spectrum-text">faster.</span></>,
    body: "Creatine, BCAAs, pre-workout and recovery formulas for every session.",
    image: "/lifestyle/athlete-hero.webp",
    position: "object-[60%_30%]",
    accent: "#ff5b1f",
    picks: "Training essentials",
    cta: "Shop performance",
  },
  men: {
    eyebrow: "Men's health",
    title: <>Strength that<br /><span className="spectrum-text">shows up.</span></>,
    body: "Testosterone support, vitality, fertility and everyday health for men.",
    image: "/lifestyle/athlete-man.webp",
    position: "object-[40%_30%]",
    accent: "#19c6ff",
    picks: "Bestsellers for him",
    cta: "Shop men's health",
  },
  women: {
    eyebrow: "Women's health",
    title: <>Power with<br /><span className="spectrum-text">balance.</span></>,
    body: "Daily multis, cycle, menopause and fertility support for every stage of life.",
    image: "/lifestyle/athlete-woman.webp",
    position: "object-[55%_25%]",
    accent: "#ff3d8b",
    picks: "Bestsellers for her",
    cta: "Shop women's health",
  },
};

export function MenuShell({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <motion.div
      id={id}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10, transition: { duration: 0.15 } }}
      transition={{ duration: 0.3, ease }}
      className="absolute inset-x-0 top-full hidden border-b border-white/10 bg-coal/95 shadow-[0_40px_80px_-20px_rgba(0,0,0,.8)] backdrop-blur-xl lg:block"
    >
      {children}
    </motion.div>
  );
}

function MiniProduct({ p, i }: { p: ProductCardData; i: number }) {
  const [kicker, rest] = splitName(p.name);
  const accent = accentFor(p.category?.slug);
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.05, duration: 0.4, ease }}>
      <Link href={`/product/${p.slug}`} className="group block">
        <span className="stage relative block aspect-[4/5] overflow-hidden rounded-2xl border border-white/[0.06]" style={{ "--stage": accent } as React.CSSProperties}>
          <ProductImage src={p.image} alt="" fill sizes="180px" className="p-[14%] drop-shadow-[0_18px_24px_rgba(0,0,0,.6)] transition-transform duration-500 ease-[var(--ease-snap)] group-hover:-translate-y-1.5 group-hover:scale-[1.06]" />
          <span className="absolute bottom-2 right-2 grid size-8 translate-y-1 place-items-center rounded-full bg-bone text-night opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight className="size-4" />
          </span>
        </span>
        {kicker && <span className="mt-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-smoke">{kicker}</span>}
        <span className="line-clamp-1 font-display text-[13px] font-extrabold uppercase leading-tight transition-colors group-hover:text-flame">{rest}</span>
        <span className="mt-0.5 line-clamp-1 min-h-4 text-[11px] text-smoke">{p.tagline ?? "\u00a0"}</span>
        <span className="mt-1 block font-display text-sm font-black tabular-nums">
          {p.variantCount > 1 && <span className="mr-1 text-[10px] font-normal text-smoke">from</span>}
          {formatPrice(p.price)}
        </span>
      </Link>
    </motion.div>
  );
}

export function CollectionMenu({ data }: { data: MenuCollection }) {
  const look = LOOK[data.key];
  const href = `/shop?category=${data.category}`;
  return (
    <div className="container-x grid grid-cols-12 gap-8 py-8">
      {/* lifestyle feature */}
      <motion.div className="col-span-3" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, ease }}>
        <Link href={href} className="group relative flex h-full min-h-[340px] flex-col justify-end overflow-hidden rounded-3xl border border-white/[0.08] p-6">
          <Image src={look.image} alt="" fill sizes="25vw" className={cn("-z-10 object-cover transition-transform duration-[1.2s] ease-[var(--ease-snap)] group-hover:scale-105", look.position)} />
          <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/60 to-night/5" />
          <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: look.accent }} />
          <span className="eyebrow mb-2" style={{ color: look.accent }}>{look.eyebrow}</span>
          <span className="h-display text-[1.9rem] leading-[0.95]">{look.title}</span>
          <span className="mt-3 text-[13px] leading-snug text-mist">{look.body}</span>
          <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-bone px-4 py-2.5 text-[11px] font-black uppercase tracking-[0.14em] text-night transition-transform group-hover:-translate-y-0.5">
            {look.cta} {data.total > 0 && <span className="text-night/50">({data.total})</span>} <ArrowRight className="size-3.5" />
          </span>
        </Link>
      </motion.div>

      {/* shop by need */}
      <div className="col-span-2 flex flex-col">
        <p className="eyebrow mb-4">Shop by need</p>
        <ul className="space-y-1">
          {data.goals.map((g, i) => (
            <motion.li key={g.slug} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.04 }}>
              <Link href={`${href}&goal=${g.slug}`} className="group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-mist transition-colors hover:bg-white/[0.05] hover:text-bone">
                <span className="flex items-center gap-2.5">
                  <span className="size-1.5 rounded-full transition-transform group-hover:scale-150" style={{ background: look.accent }} />
                  {g.name}
                </span>
                <ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
              </Link>
            </motion.li>
          ))}
          <li>
            <Link href={`${href}&sort=newest`} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-mist hover:bg-white/[0.05] hover:text-bone">
              <Sparkles className="size-3.5 text-sun" /> New in
            </Link>
          </li>
          <li>
            <Link href={`${href}&veg=true`} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-mist hover:bg-white/[0.05] hover:text-bone">
              <span className="size-1.5 rounded-full bg-volt" /> Vegan picks
            </Link>
          </li>
        </ul>
      </div>

      {/* products + journal */}
      <div className="col-span-7 flex flex-col">
        <div className="mb-4 flex items-center justify-between">
          <p className="eyebrow">{look.picks}</p>
          <Link href={href} className="group inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-mist hover:text-bone">
            View all <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {data.products.map((p, i) => <MiniProduct key={p.id} p={p} i={i} />)}
        </div>
        {data.post && (
          <Link href={`/blog/${data.post.slug}`} className="group mt-6 flex items-center gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3 pr-5 transition-colors hover:border-white/15">
            {data.post.coverImage && (
              <span className="relative h-14 w-24 shrink-0 overflow-hidden rounded-xl">
                <Image src={data.post.coverImage} alt="" fill sizes="96px" className="object-cover" />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: look.accent }}>
                <BookOpen className="size-3" /> From the Journal · {data.post.readingMinutes} min read
              </span>
              <span className="mt-0.5 line-clamp-1 text-sm font-semibold transition-colors group-hover:text-flame">{data.post.title}</span>
            </span>
            <ArrowUpRight className="size-4 shrink-0 text-smoke transition-colors group-hover:text-bone" />
          </Link>
        )}
      </div>
    </div>
  );
}

function offerHeadline(o: Offer) {
  if (o.type === "FREE_SHIPPING") return { big: "Free", small: "delivery", Icon: Truck, color: "#19c6ff" };
  if (o.type === "PERCENT") return { big: `${o.value}%`, small: "off", Icon: Percent, color: o.firstOrderOnly ? "#7ee03a" : "#ff5b1f" };
  return { big: formatPrice(o.value), small: "off", Icon: Gift, color: "#ffc21a" };
}

function OfferTicket({ offer, i }: { offer: Offer; i: number }) {
  const setCoupon = useCart((s) => s.setCoupon);
  const [done, setDone] = useState(false);
  const h = offerHeadline(offer);
  const conditions = [
    offer.firstOrderOnly && "First order",
    offer.minOrder > 0 && `Orders over ${formatPrice(offer.minOrder)}`,
    offer.maxDiscount && `Up to ${formatPrice(offer.maxDiscount)} off`,
  ].filter(Boolean);
  return (
    <motion.li
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.06 + i * 0.06, duration: 0.4, ease }}
      className="relative flex items-stretch overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03]"
    >
      <span className="flex w-28 shrink-0 flex-col items-center justify-center border-r border-dashed border-white/15 px-3 py-4" style={{ background: `${h.color}14` }}>
        <span className="font-display text-2xl font-black leading-none" style={{ color: h.color }}>{h.big}</span>
        <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-mist">{h.small}</span>
      </span>
      <span className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3">
        <span className="min-w-0">
          <span className="block text-[13.5px] font-semibold text-bone">{offer.description ?? offer.code}</span>
          {conditions.length > 0 && <span className="mt-0.5 block truncate text-[11px] text-smoke">{conditions.join(" · ")}</span>}
        </span>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard?.writeText(offer.code).catch(() => {});
            setCoupon(offer.code);
            setDone(true);
            toast.success(`${offer.code} copied`, { description: "It's been added to your bag too." });
            setTimeout(() => setDone(false), 2000);
          }}
          className="flex shrink-0 items-center gap-2 rounded-xl border border-dashed border-white/25 px-3 py-2 font-mono text-xs font-bold tracking-[0.15em] transition-colors hover:border-flame hover:text-flame"
          aria-label={`Copy code ${offer.code}`}
        >
          {offer.code}
          {done ? <Check className="size-3.5 text-volt" /> : <Copy className="size-3.5 text-mist" />}
        </button>
      </span>
    </motion.li>
  );
}

export function OffersMenu({ offers, popular }: Pick<NavMenus, "offers" | "popular">) {
  return (
    <div className="container-x grid grid-cols-12 gap-8 py-8">
      <motion.div className="col-span-4" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, ease }}>
        <Link href="/offers" className="group relative flex h-full min-h-[320px] flex-col justify-between overflow-hidden rounded-3xl p-7 text-night">
          <span aria-hidden className="spectrum absolute inset-0 -z-10" />
          <span aria-hidden className="absolute -right-16 -top-16 -z-10 size-64 rounded-full border-[28px] border-white/25 transition-transform duration-700 group-hover:scale-110" />
          <span aria-hidden className="absolute -bottom-20 -left-10 -z-10 size-56 rounded-full bg-white/15 blur-2xl" />
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.3em]">This week at Supremo</span>
          <span>
            <span className="h-display block text-5xl leading-[0.9]">Save on<br />your stack.</span>
            <span className="mt-3 block max-w-xs text-sm font-medium text-night/75">Codes apply at checkout — tap one to copy it and we&apos;ll add it to your bag.</span>
            <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-night px-5 py-3 text-[11px] font-black uppercase tracking-[0.14em] text-bone transition-transform group-hover:-translate-y-0.5">
              All offers <ArrowRight className="size-3.5" />
            </span>
          </span>
        </Link>
      </motion.div>

      <div className="col-span-5">
        <p className="eyebrow mb-4">Active codes</p>
        {offers.length ? (
          <ul className="space-y-3">{offers.slice(0, 4).map((o, i) => <OfferTicket key={o.code} offer={o} i={i} />)}</ul>
        ) : (
          <p className="text-sm text-smoke">No codes running right now — join the Supremo list to hear about the next one first.</p>
        )}
      </div>

      <div className="col-span-3 flex flex-col">
        <p className="eyebrow mb-4">Most popular</p>
        <ul className="space-y-2">
          {popular.map((p, i) => {
            const [, rest] = splitName(p.name);
            return (
              <motion.li key={p.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                <Link href={`/product/${p.slug}`} className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-white/[0.05]">
                  <span className="stage relative size-14 shrink-0 overflow-hidden rounded-xl" style={{ "--stage": accentFor(p.category?.slug) } as React.CSSProperties}>
                    <ProductImage src={p.image} alt="" fill sizes="56px" className="p-1.5 transition-transform group-hover:scale-110" />
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-1 font-display text-[12.5px] font-extrabold uppercase group-hover:text-flame">{rest}</span>
                    <span className="font-display text-sm font-black tabular-nums">{formatPrice(p.price)}</span>
                  </span>
                </Link>
              </motion.li>
            );
          })}
        </ul>
        <Link href="/shop?sort=popular" className="group mt-auto inline-flex items-center gap-2 pt-5 font-display text-sm font-extrabold uppercase">
          Build your stack <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}
