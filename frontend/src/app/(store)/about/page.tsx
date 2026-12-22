import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Award, BadgeCheck, Dumbbell, FlaskConical, Globe2, HeartPulse, Leaf, Sparkles } from "lucide-react";
import { Certifications } from "@/components/home/lifestyle";
import { PageHero } from "@/components/pages/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { ProductImage } from "@/components/ui/product-image";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";
import { getCategories } from "@/lib/queries";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Supremo Nutrition is a quality supplement supplier for health and wellness — HACCP-certified, non-GMO, vegan-friendly formulas trusted by athletes and health-conscious people worldwide.",
  alternates: { canonical: "/about" },
};

const PILLARS = [
  {
    Icon: Award,
    color: "#ff5b1f",
    title: "A commitment to quality",
    body: "We take pride in being recognised as one of the best food supplement companies in the world. Our products are trusted by athletes, fitness enthusiasts and health-conscious people around the globe.",
  },
  {
    Icon: Leaf,
    color: "#7ee03a",
    title: "Natural supplements for good health",
    body: "We follow strict guidelines so our supplements are GMO-free and free of unnecessary additives, gluten, dairy and other common allergens. All of them are HACCP certified for ingredient accuracy — so you can take them with absolute confidence.",
  },
  {
    Icon: BadgeCheck,
    color: "#19c6ff",
    title: "A trusted, toxin-free supplier",
    body: "Don't settle for the endless cycle of dieting and losing. We've created a comprehensive, research-backed range built on nutrient-rich vegan extracts that are easy to take and genuinely effective.",
  },
  {
    Icon: Globe2,
    color: "#ffc21a",
    title: "A leading private-label brand",
    body: "Supremo Nutrition is one of the most prominent and fastest-growing suppliers of health-related dietary supplements and functional foods worldwide — unadulterated, vegan-based nutraceuticals you can rely on.",
  },
];

const NEEDS = [
  { Icon: Dumbbell, label: "Sports performance & fatigue" },
  { Icon: HeartPulse, label: "Bone & joint health" },
  { Icon: Sparkles, label: "Daily macro & micronutrients" },
  { Icon: FlaskConical, label: "Energy & immunity" },
];

export default async function AboutPage() {
  const categories = await getCategories().catch(() => []);

  return (
    <div className="pb-24">
      <PageHero
        eyebrow="About Supremo Nutrition"
        title={<>Quality supplements for <span className="spectrum-text">health & wellness.</span></>}
        sub="Supremo Nutrition is a leading brand in the health supplement industry. Our mission is to provide the best food supplements to our customers — ensuring they receive the highest quality products available."
        image="/lifestyle/athlete-hero.webp"
        position="object-[70%_30%]"
      >
        <ButtonLink href="/shop" size="lg">Shop the range <ArrowRight className="size-4" /></ButtonLink>
        <ButtonLink href="/our-team" size="lg" variant="outline">Meet the team</ButtonLink>
      </PageHero>

      {/* what is a food supplement */}
      <section className="container-x grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <p className="eyebrow mb-4">The basics</p>
          <h2 className="h-display text-3xl sm:text-5xl">What is a <span className="spectrum-text">food supplement?</span></h2>
          <p className="mt-6 leading-relaxed text-mist">
            A food supplement is any product that provides additional nutrients to the body. Whether you&apos;re looking to improve your
            overall health, boost your immune system or support your fitness goals, the right supplement helps fill the gaps a busy life
            leaves in your diet.
          </p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {NEEDS.map(({ Icon, label }) => (
              <li key={label} className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3 text-sm">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-flame/15 text-flame"><Icon className="size-5" /></span>
                {label}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-white/10 sm:rounded-[2.5rem]">
              <Image src="/lifestyle/athlete-man.webp" alt="Athlete preparing a Supremo Nutrition shake in the gym" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[45%_30%]" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/70 to-transparent" />
            </div>
            <div className="glass absolute -bottom-5 left-4 flex items-center gap-3 rounded-2xl px-4 py-3 sm:-bottom-6 sm:left-8">
              <span className="font-display text-3xl font-black text-volt">100%</span>
              <span className="text-xs leading-tight text-mist">Non-GMO<br />formulas</span>
            </div>
          </div>
        </Reveal>
      </section>

      {/* pillars */}
      <section className="border-y border-white/10 bg-coal py-16 sm:py-24">
        <div className="container-x">
          <Reveal className="max-w-2xl">
            <p className="eyebrow mb-4">Why Supremo</p>
            <h2 className="h-display text-3xl sm:text-5xl">Restore your <span className="spectrum-text">vitality.</span></h2>
            <p className="mt-4 text-mist">Quality natural supplements, made the right way — for good health that lasts.</p>
          </Reveal>
          <Stagger className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5">
            {PILLARS.map(({ Icon, color, title, body }, i) => (
              <StaggerItem key={title} className="h-full">
                <article className="card relative h-full overflow-hidden p-6 sm:p-8">
                  <div aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full blur-3xl" style={{ background: `${color}26` }} />
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-2xl" style={{ background: `${color}1f`, color }}><Icon className="size-6" /></span>
                    <span className="font-mono text-xs text-smoke">0{i + 1}</span>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-black uppercase sm:text-2xl" style={{ fontStretch: "85%" }}>{title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-mist sm:text-[15px]">{body}</p>
                </article>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* regain your vitality — photo statement */}
      <section className="container-x py-16 sm:py-24">
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-[2rem] border border-white/10 sm:rounded-[2.5rem]">
            <Image src="/lifestyle/athlete-woman-hd.webp" alt="" fill sizes="100vw" className="-z-20 object-cover object-[60%_30%]" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,var(--color-night)_25%,rgba(10,10,12,.8)_55%,rgba(10,10,12,.35))]" />
            <div className="max-w-xl p-7 sm:p-12 lg:p-16">
              <p className="eyebrow mb-4 text-berry">Regain your vitality</p>
              <h2 className="h-display text-3xl sm:text-5xl">Struggling with fatigue, joint pain or <span className="spectrum-text">low immunity?</span></h2>
              <p className="mt-5 leading-relaxed text-mist">
                It&apos;s time to turn to all-in-one food supplements that help you regain your vitality. We supply premium-quality
                supplements designed to support an active lifestyle, strong bones and joints, your daily macronutrient needs and better
                energy levels.
              </p>
              <ButtonLink href="/shop" className="mt-8">Find your formula <ArrowRight className="size-4" /></ButtonLink>
            </div>
          </div>
        </Reveal>
      </section>

      <Certifications />

      {/* best supplement brand */}
      <section className="container-x grid gap-10 py-16 sm:py-24 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <Reveal>
          <p className="eyebrow mb-4">Made with care</p>
          <h2 className="h-display text-3xl sm:text-5xl">The best ingredients. <span className="text-smoke">The latest science.</span></h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="text-lg leading-relaxed text-mist">
            As one of the largest supplement suppliers, we take great care in producing our products. We use only the best ingredients and
            the latest scientific research to make sure our supplements are effective and safe.
          </p>
          <p className="mt-4 leading-relaxed text-mist">
            We&apos;re proud to be one of the top nutritional product suppliers in the world, and we&apos;re constantly working to improve
            our products and services — from sports nutrition and multivitamins to supplements that support healthy ageing, bone and
            joint health, immune function and energy.
          </p>
        </Reveal>
      </section>

      {/* the range */}
      {categories.length > 0 && (
        <section className="container-x">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="h-display text-3xl sm:text-4xl">Explore the <span className="spectrum-text">range</span></h2>
            <Link href="/shop" className="group inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-mist hover:text-bone">
              Shop all <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
            {categories.map((c) => (
              <StaggerItem key={c.id} className="h-full">
                <Link
                  href={`/shop?category=${c.slug}`}
                  className="stage group relative flex h-full min-h-48 flex-col overflow-hidden rounded-3xl border border-white/[0.06] p-4 sm:min-h-56 sm:p-5"
                  style={{ "--stage": c.accent ?? "#ff5b1f" } as React.CSSProperties}
                >
                  <ProductImage src={c.image} alt="" width={180} height={220} className="mx-auto h-24 w-auto drop-shadow-2xl transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-105 sm:h-32" />
                  <span className="mt-auto pt-3 font-display text-sm font-extrabold uppercase leading-tight">{c.name}</span>
                  <span className="flex items-center justify-between text-[11px] text-smoke">
                    {c.productCount} products <ArrowUpRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      {/* next steps */}
      <section className="container-x mt-16 grid gap-4 sm:mt-24 md:grid-cols-3">
        {[
          { href: "/our-team", eyebrow: "People", title: "Meet our team", body: "Scientists, regulatory experts and specialists on four continents." },
          { href: "/distributor", eyebrow: "Partners", title: "Become a distributor", body: "Territory rights, trade pricing and marketing support." },
          { href: "/contact", eyebrow: "Talk to us", title: "Get in touch", body: "Offices in London, Florida, Dubai and Mumbai." },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="card group flex flex-col p-6 transition-colors hover:border-white/20 sm:p-7">
            <span className="eyebrow">{l.eyebrow}</span>
            <span className="mt-3 flex items-center justify-between gap-3 font-display text-xl font-black uppercase">
              {l.title}
              <ArrowUpRight className="size-5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
            <span className="mt-2 text-sm text-mist">{l.body}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
