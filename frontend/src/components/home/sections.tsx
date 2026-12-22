import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bone,
  Brain,
  Dumbbell,
  FlaskConical,
  Flame,
  HeartPulse,
  Leaf,
  Moon,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Truck,
  Zap,
} from "lucide-react";
import { ProductImage } from "@/components/ui/product-image";
import { ButtonLink } from "@/components/ui/button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/misc";
import { cn, formatPrice, splitName } from "@/lib/utils";
import type { Banner, Category, Goal, ProductDetail } from "@/lib/types";

/* ───────────── USP ticker ───────────── */
export function UspTicker() {
  const items = ["HACCP certified", "Non-GMO", "Vegan extracts", "Gluten & dairy free", "Free UK delivery over £40", "14-day returns", "Research-backed"];
  const row = [...items, ...items];
  return (
    <div className="relative overflow-hidden border-b border-white/10 py-6">
      <div className="flex w-max animate-marquee items-center gap-10 [animation-duration:55s]">
        {[...row, ...row].map((t, i) => (
          <span key={i} className="flex items-center gap-10 whitespace-nowrap font-display text-3xl font-black uppercase text-white/85 sm:text-5xl" style={{ fontStretch: "80%" }}>
            {t}
            <span className="spectrum size-3 rotate-45 rounded-sm" />
          </span>
        ))}
      </div>
    </div>
  );
}

/* ───────────── Category bento ───────────── */
export function CategoryBento({ categories }: { categories: Category[] }) {
  return (
    <section className="container-x py-24">
      <Reveal>
        <SectionHeading eyebrow="Shop by category" title={<>Find your <span className="spectrum-text">formula</span></>} sub="Five focused ranges — from training staples to everyday essentials." />
      </Reveal>
      <Stagger className="mt-12 grid auto-rows-[260px] grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:auto-rows-[300px]">
        {categories.map((c, i) => (
          <StaggerItem key={c.id} className={cn(i === 0 && "col-span-2 row-span-2")}>
            <Link
              href={`/shop?category=${c.slug}`}
              className="stage group relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-white/[0.06] p-6 sm:p-8"
              style={{ "--stage": c.accent ?? "#ff5b1f" } as React.CSSProperties}
            >
              <div className="relative z-10">
                <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: c.accent ?? undefined }}>
                  {String(i + 1).padStart(2, "0")} · {c.productCount} products
                </p>
                <h3 className={cn("mt-2 font-display font-black uppercase leading-[0.9]", i === 0 ? "text-4xl sm:text-6xl" : "text-xl sm:text-3xl")} style={{ fontStretch: "85%" }}>
                  {c.name}
                </h3>
                {i === 0 && <p className="mt-3 max-w-xs text-sm text-mist">{c.description}</p>}
              </div>
              <ProductImage
                src={c.image}
                alt=""
                width={i === 0 ? 520 : 260}
                height={i === 0 ? 620 : 300}
                className={cn(
                  "absolute drop-shadow-[0_30px_40px_rgba(0,0,0,.6)] transition-transform duration-700 ease-[var(--ease-snap)] group-hover:-translate-y-3 group-hover:rotate-[-4deg] group-hover:scale-105",
                  i === 0 ? "bottom-[-4%] right-[4%] h-[58%] w-auto sm:h-[72%]" : "bottom-[-8%] right-[-6%] h-[52%] w-auto sm:right-[-2%] sm:h-[72%]",
                )}
              />
              <span className="relative z-10 mt-auto inline-flex size-12 items-center justify-center rounded-full border border-white/15 bg-night/40 backdrop-blur transition-all duration-500 group-hover:w-32 group-hover:justify-between group-hover:bg-bone group-hover:px-4 group-hover:text-night">
                <span className="hidden text-[11px] font-black uppercase tracking-widest group-hover:inline">Shop</span>
                <ArrowUpRight className="size-5" />
              </span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/* ───────────── Goals ───────────── */
const GOAL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  performance: Dumbbell,
  recovery: RotateCcw,
  energy: Zap,
  "weight-management": Scale,
  "hormone-balance": Flame,
  fertility: Sparkles,
  immunity: ShieldCheck,
  "bones-joints": Bone,
  "heart-health": HeartPulse,
  "hair-skin-nails": Sparkles,
  "brain-focus": Brain,
  "sleep-stress": Moon,
  "detox-digestion": Leaf,
};
const GOAL_COLORS = ["#ff5b1f", "#ffc21a", "#7ee03a", "#19c6ff", "#ff3d8b"];

export function GoalGrid({ goals }: { goals: Goal[] }) {
  return (
    <section className="border-y border-white/10 bg-coal py-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading eyebrow="Shop by goal" title={<>What are you <span className="spectrum-text">training for?</span></>} align="center" />
        </Reveal>
        <Stagger className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" gap={0.04}>
          {goals.slice(0, 10).map((g, i) => {
            const Icon = GOAL_ICONS[g.slug] ?? Sparkles;
            const color = GOAL_COLORS[i % GOAL_COLORS.length];
            return (
              <StaggerItem key={g.slug}>
                <Link
                  href={`/shop?goal=${g.slug}`}
                  className="group relative flex h-full items-center gap-3 overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite p-4 transition-all duration-500 hover:-translate-y-1 hover:border-white/15"
                >
                  <span
                    className="grid size-11 shrink-0 place-items-center rounded-xl transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110"
                    style={{ background: `${color}1f`, color }}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="text-sm font-bold leading-tight">{g.name}</span>
                  <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100" style={{ background: color }} />
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}

/* ───────────── Promo banners ───────────── */
export function PromoBanners({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null;
  return (
    <section className="container-x grid gap-5 py-24 md:grid-cols-2">
      {banners.slice(0, 2).map((b, i) => (
        <Reveal key={b.id} delay={i * 0.1} className="h-full">
          <Link
            href={b.ctaHref ?? "/shop"}
            className="noise group relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden rounded-[2rem] p-8 sm:p-10"
            style={{ background: `linear-gradient(135deg, ${b.accent ?? "#ff5b1f"} 0%, ${b.accent ?? "#ff5b1f"}cc 45%, #0e0e12 120%)` }}
          >
            <span aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full border-[40px] border-white/10 transition-transform duration-700 group-hover:scale-125" />
            <div className="relative text-night">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.25em]">{b.eyebrow}</p>
              <h3 className="mt-3 max-w-sm font-display text-4xl font-black uppercase leading-[0.9] sm:text-5xl" style={{ fontStretch: "85%" }}>
                {b.title}
              </h3>
              {b.subtitle && <p className="mt-3 max-w-sm text-sm font-medium text-night/75">{b.subtitle}</p>}
            </div>
            <span className="relative mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-night px-6 py-3 text-xs font-bold uppercase tracking-widest text-bone transition-all group-hover:gap-4">
              {b.ctaLabel ?? "Shop now"} <ArrowRight className="size-4" />
            </span>
          </Link>
        </Reveal>
      ))}
    </section>
  );
}

/* ───────────── Why Supremo ───────────── */
const PILLARS = [
  { Icon: ShieldCheck, title: "HACCP certified", body: "Produced to HACCP standards for ingredient accuracy, batch after batch.", color: "#7ee03a" },
  { Icon: FlaskConical, title: "Research-backed", body: "Every formula starts with the evidence behind its ingredients and doses.", color: "#19c6ff" },
  { Icon: Leaf, title: "Clean & plant-based", body: "Non-GMO, with vegan extracts and no gluten, dairy or unnecessary additives.", color: "#ffc21a" },
  { Icon: Truck, title: "Fast UK delivery", body: "Same-day dispatch before 1pm. Free standard delivery on orders over £40.", color: "#ff5b1f" },
];

export function WhySupremo() {
  return (
    <section className="container-x py-24">
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-5">
          <p className="eyebrow mb-4 flex items-center gap-2"><span className="spectrum h-px w-8" />Why Supremo</p>
          <h2 className="h-display text-5xl sm:text-6xl lg:text-7xl">
            No fillers.<br />No shortcuts.<br /><span className="spectrum-text">Just results.</span>
          </h2>
          <p className="mt-6 max-w-md text-mist">
            We make supplements for people who read the label. Clear doses, clean ingredients and formulas built around
            what your body actually needs — for training days and every day in between.
          </p>
          <ButtonLink href="/about" variant="outline" className="mt-8">
            Our story <ArrowRight className="size-4" />
          </ButtonLink>
        </Reveal>
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {PILLARS.map(({ Icon, title, body, color }, i) => (
            <StaggerItem key={title}>
              <div className={cn("card group relative h-full overflow-hidden p-7 transition-colors hover:border-white/15", i % 2 === 1 && "sm:translate-y-10")}>
                <span aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-40" style={{ background: color }} />
                <span className="relative grid size-12 place-items-center rounded-2xl" style={{ background: `${color}1a`, color }}>
                  <Icon className="size-6" />
                </span>
                <h3 className="relative mt-6 font-display text-xl font-extrabold uppercase">{title}</h3>
                <p className="relative mt-2 text-sm leading-relaxed text-mist">{body}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ───────────── Formula spotlight ───────────── */
export function FormulaSpotlight({ product }: { product: ProductDetail | null }) {
  if (!product) return null;
  const [kicker, rest] = splitName(product.name);
  const facts = product.images.length > 2 ? product.images[product.images.length - 1] : null;
  const ingredients = (product.ingredients ?? "")
    .split(/,|;| and /)
    .map((s) => s.trim())
    .filter((s) => /\d/.test(s))
    .slice(0, 8);
  return (
    <section className="noise relative overflow-hidden border-y border-white/10 bg-coal py-24">
      <div aria-hidden className="absolute left-1/2 top-1/2 size-[70vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan/10 blur-[120px]" />
      <div className="container-x relative grid items-center gap-12 lg:grid-cols-2">
        <Reveal className="relative order-2 lg:order-1">
          <div className="relative mx-auto aspect-square max-w-xl">
            <ProductImage src={product.images[0]} alt={product.name} fill sizes="(max-width:1024px) 90vw, 45vw" className="z-10 animate-float p-[10%] drop-shadow-[0_40px_50px_rgba(0,0,0,.7)]" />
            {facts && (
              <div className="absolute -right-2 bottom-4 w-[46%] rotate-6 overflow-hidden rounded-2xl border border-white/10 shadow-2xl transition-transform duration-500 hover:rotate-0 hover:scale-105 sm:right-0">
                <ProductImage src={facts} alt={`${product.name} supplement facts`} width={420} height={480} className="h-auto w-full" />
              </div>
            )}
          </div>
        </Reveal>
        <Reveal className="order-1 lg:order-2" delay={0.1}>
          <p className="eyebrow mb-4 flex items-center gap-2 text-cyan"><span className="h-px w-8 bg-cyan" />Formula spotlight</p>
          <h2 className="h-display text-5xl sm:text-6xl">
            {kicker && <span className="block text-2xl text-smoke sm:text-3xl">{kicker}</span>}
            {rest}
          </h2>
          <p className="mt-5 max-w-lg text-mist">{product.shortDescription ?? product.tagline}</p>
          {ingredients.length > 0 && (
            <ul className="mt-8 grid gap-2 sm:grid-cols-2">
              {ingredients.map((ing) => (
                <li key={ing} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-graphite px-4 py-3 text-sm">
                  <span className="size-1.5 shrink-0 rounded-full bg-cyan" />
                  {ing.replace(/^The key nutrients contain in our .*? include;?\s*/i, "")}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-9 flex flex-wrap items-center gap-5">
            <ButtonLink href={`/product/${product.slug}`} size="lg">
              Explore the formula <ArrowRight className="size-4" />
            </ButtonLink>
            <span className="font-display text-3xl font-black tabular-nums">{formatPrice(product.price)}</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
