import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Award, BadgeCheck, Factory, Leaf, ShieldCheck, Sprout } from "lucide-react";
import { BlogCard } from "@/components/blog/blog-card";
import { ButtonLink } from "@/components/ui/button";
import { ProductImage } from "@/components/ui/product-image";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/misc";
import type { BlogCard as Post, ProductCardData } from "@/lib/types";

/* ───────────── Built for him / her ───────────── */
type Persona = {
  eyebrow: string;
  title: React.ReactNode;
  body: string;
  href: string;
  cta: string;
  image: string;
  position: string;
  accent: string;
  product?: ProductCardData;
};

export function AthleteSplit({ him, her }: { him?: ProductCardData; her?: ProductCardData }) {
  const personas: Persona[] = [
    {
      eyebrow: "Men's performance",
      title: <>Strength that <span className="text-flame">shows up</span></>,
      body: "Creatine, testosterone support and recovery formulas for heavier lifts and faster comebacks.",
      href: "/shop?category=mens-health",
      cta: "Shop for him",
      image: "/lifestyle/athlete-man.webp",
      position: "object-[60%_30%]",
      accent: "#19c6ff",
      product: him,
    },
    {
      eyebrow: "Women's health",
      title: <>Power with <span className="text-berry">balance</span></>,
      body: "Daily multis, hormone and cycle support made for active women at every stage.",
      href: "/shop?category=womens-health",
      cta: "Shop for her",
      image: "/lifestyle/athlete-woman.webp",
      position: "object-[62%_30%]",
      accent: "#ff3d8b",
      product: her,
    },
  ];
  return (
    <section className="container-x py-20">
      <Reveal>
        <SectionHeading
          eyebrow="Train with purpose"
          title={<>Built for <span className="spectrum-text">every body</span></>}
          sub="Formulas designed around how men and women actually train, recover and live."
          className="mb-10"
        />
      </Reveal>
      <Stagger className="grid gap-5 lg:grid-cols-2">
        {personas.map((p) => (
          <StaggerItem key={p.href}>
            <Link href={p.href} className="group relative block aspect-[4/5] overflow-hidden rounded-[2rem] border border-white/[0.06] sm:aspect-[16/11]">
              <Image src={p.image} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className={`${p.position} object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105`} />
              <div className="absolute inset-0 bg-gradient-to-t from-night via-night/40 to-transparent" />
              <div aria-hidden className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100" style={{ background: `radial-gradient(60% 50% at 20% 100%, ${p.accent}40, transparent 70%)` }} />
              {p.product && (
                <div className="absolute right-4 top-4 w-28 rotate-6 transition-transform duration-700 group-hover:-translate-y-1 group-hover:rotate-0 sm:right-8 sm:top-8 sm:w-36">
                  <div className="relative aspect-square">
                    <ProductImage src={p.product.image} alt={p.product.name} fill sizes="150px" className="object-contain drop-shadow-[0_25px_30px_rgba(0,0,0,.7)]" />
                  </div>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 p-7 sm:p-10">
                <p className="eyebrow mb-3" style={{ color: p.accent }}>{p.eyebrow}</p>
                <h3 className="h-display text-4xl sm:text-5xl">{p.title}</h3>
                <p className="mt-3 max-w-md text-sm text-mist sm:text-base">{p.body}</p>
                <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-bone px-6 py-3 text-xs font-bold uppercase tracking-widest text-night transition-transform group-hover:-translate-y-0.5">
                  {p.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/* ───────────── Certifications ───────────── */
const BADGES = [
  { Icon: ShieldCheck, label: "HACCP", sub: "Food safety certified", color: "#7ee03a" },
  { Icon: Factory, label: "GMP", sub: "Good manufacturing practice", color: "#19c6ff" },
  { Icon: Award, label: "ISO", sub: "Certified company", color: "#ffc21a" },
  { Icon: Sprout, label: "Non-GMO", sub: "Clean ingredients", color: "#ff5b1f" },
  { Icon: Leaf, label: "Vegan", sub: "Across much of the range", color: "#ff3d8b" },
];

export function Certifications() {
  return (
    <section className="border-y border-white/[0.06] bg-coal/60">
      <Stagger className="container-x grid grid-cols-2 gap-px py-2 sm:grid-cols-3 lg:grid-cols-5">
        {BADGES.map(({ Icon, label, sub, color }) => (
          <StaggerItem key={label}>
            <div className="group flex items-center gap-4 px-3 py-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110" style={{ background: `${color}1a`, color }}>
                <Icon className="size-6" />
              </span>
              <span>
                <b className="block font-display text-lg font-black uppercase leading-none">{label}</b>
                <span className="mt-1 block text-xs text-smoke">{sub}</span>
              </span>
            </div>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/* ───────────── Journal ───────────── */
export function JournalSection({ posts }: { posts: Post[] }) {
  if (posts.length === 0) return null;
  return (
    <section className="container-x py-24">
      <Reveal>
        <SectionHeading
          eyebrow="The Journal"
          title={<>Train <span className="spectrum-text">smarter</span></>}
          sub="Research-backed guides on performance, recovery and everyday health."
          action={<ButtonLink href="/blog" variant="outline" size="sm">All articles <ArrowRight className="size-4" /></ButtonLink>}
          className="mb-10"
        />
      </Reveal>
      <Stagger className="grid gap-5 md:grid-cols-3">
        {posts.map((p) => (
          <StaggerItem key={p.id}><BlogCard post={p} /></StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/* ───────────── Partner CTA ───────────── */
export function PartnerCta() {
  return (
    <section className="container-x pb-24">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.06]">
          <Image src="/lifestyle/athlete-hero.webp" alt="" fill sizes="100vw" className="object-cover object-[70%_40%] opacity-50" />
          <div className="absolute inset-0 bg-[linear-gradient(100deg,var(--color-night)_25%,rgba(10,10,12,.75)_55%,rgba(10,10,12,.2))]" />
          <div className="relative grid gap-10 p-8 sm:p-14 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <p className="eyebrow mb-4 flex items-center gap-2"><span className="spectrum h-px w-8" />Partner with us</p>
              <h2 className="h-display text-4xl sm:text-6xl">Grow with the <span className="spectrum-text">Supremo family.</span></h2>
              <p className="mt-5 max-w-lg text-mist">Distribute our range in your territory or introduce new partners and earn — with marketing support from our team every step of the way.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {[
                { href: "/distributor", title: "Become a distributor", body: "Territory rights, trade pricing, marketing tools", Icon: BadgeCheck },
                { href: "/introducer", title: "Business introducer scheme", body: "Introduce partners, earn commission", Icon: Award },
              ].map(({ href, title, body, Icon }) => (
                <Link key={href} href={href} className="glass group flex items-center gap-4 rounded-2xl p-5 transition-colors hover:border-white/25">
                  <span className="spectrum grid size-11 shrink-0 place-items-center rounded-xl text-night"><Icon className="size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <b className="block font-display font-extrabold uppercase">{title}</b>
                    <span className="block text-xs text-mist">{body}</span>
                  </span>
                  <ArrowUpRight className="size-5 shrink-0 text-mist transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-bone" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
