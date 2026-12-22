import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, ClipboardList, BadgePercent, Headphones, Map, Megaphone, PackageCheck, Sparkles } from "lucide-react";
import { PageHero } from "@/components/pages/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";

export const metadata: Metadata = {
  title: "Become a distributor",
  description:
    "Join the Supremo Nutrition distributor network. Quality-assured nutraceutical supplements, exclusive trade deals, marketing tools and ongoing support from our health experts.",
  alternates: { canonical: "/distributor" },
};

const BENEFITS = [
  { Icon: Map, color: "#19c6ff", title: "Territory rights", body: "Sought-after distribution rights in your region, so you can build a business your community relies on." },
  { Icon: BadgePercent, color: "#ff5b1f", title: "Exclusive deals", body: "Trade pricing, exclusive offers and bulk discounts on quality-assured supplements." },
  { Icon: Megaphone, color: "#ff3d8b", title: "Marketing tools", body: "Product imagery, presentations and campaign material ready to use." },
  { Icon: Headphones, color: "#7ee03a", title: "Personal support", body: "A dedicated contact and advice from our team of health experts." },
  { Icon: PackageCheck, color: "#ffc21a", title: "Quality assured", body: "HACCP certified, GMP-manufactured, non-GMO formulas you can stand behind." },
  { Icon: Sparkles, color: "#9b8cff", title: "A growing range", body: "Performance, men's and women's health, vitamins and daily wellness." },
];

export default function DistributorPage() {
  return (
    <div className="pb-24">
      <PageHero
        eyebrow="Distributor programme"
        title={<>Become part of the <span className="spectrum-text">Supremo family.</span></>}
        sub="Upgrade your career and your health goals. Distribute a growing nutraceutical brand — and spread wellness through your own network."
        image="/pages/distributor-hero.webp"
        position="object-[70%_center]"
      >
        <ButtonLink href="/distributor-form" size="lg">Apply now <ArrowRight className="size-4" /></ButtonLink>
        <ButtonLink href="/shop" size="lg" variant="outline">See the range</ButtonLink>
      </PageHero>

      <section className="container-x grid items-center gap-12 py-20 lg:grid-cols-2">
        <Reveal>
          <p className="eyebrow mb-4">Why distribute Supremo</p>
          <h2 className="h-display text-4xl sm:text-5xl">Sought-after partners for your <span className="spectrum-text">supplement business.</span></h2>
          <p className="mt-6 leading-relaxed text-mist">
            Now&apos;s your chance to join the growing Supremo Nutrition network. Stock up on quality-assured dietary supplements in bulk and enjoy strong returns when you distribute them —
            with access to powerful marketing tools, ongoing support and advice from our health experts.
          </p>
          <p className="mt-4 leading-relaxed text-mist">
            As a Supremo distributor you&apos;ll have access to exclusive deals, discounts, personalised support, marketing material and more — making it easier to fulfil your mission while building a thriving business.
          </p>
        </Reveal>
        <Reveal delay={0.1} className="grid grid-cols-2 gap-4">
          {["/pages/distributor-1.webp", "/pages/distributor-2.webp"].map((src, k) => (
            <div key={src} className={`relative aspect-[396/335] overflow-hidden rounded-3xl border border-white/10 bg-white ${k === 1 ? "translate-y-10" : ""}`}>
              <Image src={src} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover" />
            </div>
          ))}
        </Reveal>
      </section>

      <section className="container-x py-12">
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map(({ Icon, color, title, body }) => (
            <StaggerItem key={title}>
              <div className="card group h-full p-7 transition-colors hover:border-white/15">
                <span className="grid size-12 place-items-center rounded-2xl transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110" style={{ background: `${color}1a`, color }}><Icon className="size-6" /></span>
                <h3 className="mt-5 font-display text-xl font-extrabold uppercase">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist">{body}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section id="apply" className="container-x grid scroll-mt-28 gap-12 py-20 lg:grid-cols-[1fr_1.15fr]">
        <Reveal>
          <p className="eyebrow mb-4">Quickly expand your business</p>
          <h2 className="h-display text-4xl sm:text-5xl">Make an impact on the lives <span className="text-smoke">around you.</span></h2>
          <p className="mt-6 leading-relaxed text-mist">
            If you&apos;re passionate about health and wellness and serious about building a profitable business that aligns with your goals, it&apos;s time to join the Supremo Nutrition family.
          </p>
          <ol className="mt-8 space-y-4">
            {["Tell us about you and your territory", "We'll review your application and call you", "Agree terms, receive stock and marketing kit", "Start sharing the power of wellness"].map((t, i) => (
              <li key={t} className="flex items-center gap-4">
                <span className="spectrum grid size-9 shrink-0 place-items-center rounded-full font-display text-sm font-black text-night">{i + 1}</span>
                <span className="text-sm text-bone">{t}</span>
              </li>
            ))}
          </ol>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="card relative overflow-hidden p-8 sm:p-10">
            <div aria-hidden className="spectrum absolute inset-x-0 top-0 h-1" />
            <span className="grid size-14 place-items-center rounded-2xl bg-flame/15 text-flame"><ClipboardList className="size-7" /></span>
            <h3 className="h-display mt-6 text-3xl sm:text-4xl">Distributor application</h3>
            <p className="mt-3 text-mist">
              Share your company details, a contact person and the products you&apos;d like to stock with indicative quantities. It takes about five minutes.
            </p>
            <ul className="mt-6 grid gap-2 text-sm text-bone sm:grid-cols-2">
              {["Company & address", "Contact person", "Products & quantities", "Your comments"].map((t) => (
                <li key={t} className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-volt" /> {t}</li>
              ))}
            </ul>
            <ButtonLink href="/distributor-form" size="lg" variant="spectrum" className="mt-8 w-full">
              Start your application <ArrowRight className="size-4" />
            </ButtonLink>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
