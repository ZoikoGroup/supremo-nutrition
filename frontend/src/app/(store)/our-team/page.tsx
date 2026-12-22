import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, Globe2, Megaphone, ShieldCheck, Truck, FlaskConical } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { ProductImage } from "@/components/ui/product-image";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";
import { getProduct, getSettings } from "@/lib/queries";
import { company, offices } from "@/lib/site";

export const metadata: Metadata = {
  title: "Our team of nutritional experts",
  description:
    "Meet the scientists, regulatory specialists, quality professionals and brand builders behind Supremo Nutrition — a wholly owned subsidiary of Zoiko Healthcare Inc.",
  alternates: { canonical: "/our-team" },
};

const PILLARS = [
  {
    Icon: FlaskConical,
    color: "#19c6ff",
    title: "Science & formulation",
    body: "Our scientists, formulation specialists and clinical researchers bring decades of nutraceutical innovation — turning the latest breakthroughs in nutritional science into rigorously validated, market-ready solutions.",
  },
  {
    Icon: ShieldCheck,
    color: "#7ee03a",
    title: "Regulatory affairs",
    body: "Regulatory leaders navigate complex international compliance frameworks, so every formulation meets — and often surpasses — global standards.",
  },
  {
    Icon: Truck,
    color: "#ffc21a",
    title: "Supply chain & quality",
    body: "Supply chain strategists, procurement experts and quality assurance professionals source the purest, most potent ingredients from trusted partners worldwide, with an uncompromising focus on integrity and safety.",
  },
  {
    Icon: Megaphone,
    color: "#ff3d8b",
    title: "Brand & commercial",
    body: "Brand architects, market analysts and digital specialists build go-to-market strategies that resonate across cultures and markets — earning lasting trust with customers and partners alike.",
  },
];

const JAR_POS = [
  "left-[2%] top-[20%] w-[44%] -rotate-12 [animation-delay:-2s]",
  "z-10 w-[58%]",
  "right-[2%] top-[24%] w-[44%] rotate-12 [animation-delay:-4s]",
];

export default async function OurTeamPage() {
  const [settings, ...jars] = await Promise.all([
    getSettings(),
    getProduct("ultimate-creatine-powder"),
    getProduct("nootropic-brain-support"),
    getProduct("ultimate-vitawomen"),
  ]);
  const shown = jars.filter((j) => j !== null);

  return (
    <div className="pb-24">
      {/* hero */}
      <section className="noise relative isolate overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10" style={{ background: "radial-gradient(45% 60% at 80% 40%, rgba(25,198,255,.18), transparent 70%), radial-gradient(40% 50% at 10% 90%, rgba(255,91,31,.14), transparent 70%)" }} />
        <div className="container-x grid items-center gap-12 py-20 lg:grid-cols-[1.1fr_1fr] lg:py-28">
          <Reveal>
            <p className="eyebrow mb-5 flex items-center gap-3"><span className="spectrum h-px w-10" />Our team</p>
            <h1 className="h-display text-5xl leading-[0.95] sm:text-7xl">
              Nutritional <span className="spectrum-text">experts</span>, worldwide.
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-mist">
              At Supremo Nutrition, our greatest asset is an extraordinary team of global professionals dedicated to advancing the science of nutrition and wellness.
              As a wholly owned subsidiary of {company.legalName}, we bring together world-class expertise, experience and vision — so every product we deliver upholds the highest standards of quality, efficacy and trust.
            </p>
          </Reveal>
          <Reveal delay={0.1} className="relative mx-auto grid aspect-square w-full max-w-lg place-items-center">
            <div aria-hidden className="absolute inset-[6%] animate-[spin_30s_linear_infinite] rounded-full opacity-60 [background:conic-gradient(from_0deg,#ff3d8b,#ff5b1f,#ffc21a,#7ee03a,#19c6ff,#ff3d8b)] [mask:radial-gradient(circle,transparent_64%,#000_65%,#000_66%,transparent_67%)]" />
            {shown.map((p, k) => (
              <div key={p.id} className={`absolute animate-float ${JAR_POS[k]}`}>
                <div className="relative aspect-square">
                  <ProductImage src={p.image} alt={p.name} fill sizes="300px" className="object-contain drop-shadow-[0_40px_40px_rgba(0,0,0,.7)]" />
                </div>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* pillars */}
      <section className="container-x py-16">
        <Reveal>
          <h2 className="h-display max-w-2xl text-4xl sm:text-5xl">Four disciplines. <span className="text-smoke">One standard.</span></h2>
        </Reveal>
        <Stagger className="mt-12 grid gap-4 md:grid-cols-2">
          {PILLARS.map(({ Icon, color, title, body }, i) => (
            <StaggerItem key={title}>
              <article className="card group relative h-full overflow-hidden p-8 transition-colors hover:border-white/15 sm:p-10">
                <span aria-hidden className="absolute -right-16 -top-16 size-56 rounded-full opacity-20 blur-3xl transition-opacity duration-700 group-hover:opacity-40" style={{ background: color }} />
                <span className="font-mono text-xs text-smoke">0{i + 1}</span>
                <span className="relative mt-4 grid size-14 place-items-center rounded-2xl" style={{ background: `${color}1a`, color }}>
                  <Icon className="size-7" />
                </span>
                <h3 className="relative mt-6 font-display text-2xl font-extrabold uppercase">{title}</h3>
                <p className="relative mt-3 leading-relaxed text-mist">{body}</p>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* mission */}
      <section className="container-x py-12">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.06] bg-coal">
            <Image src="/lifestyle/athlete-man.webp" alt="" fill sizes="100vw" className="object-cover object-[65%_35%] opacity-35" />
            <div className="absolute inset-0 bg-gradient-to-r from-coal via-coal/80 to-transparent" />
            <div className="relative max-w-2xl p-8 sm:p-14">
              <p className="eyebrow mb-4">Our mission</p>
              <blockquote className="h-display text-3xl leading-tight sm:text-4xl">
                “To empower healthier lives through pioneering nutraceutical solutions.”
              </blockquote>
              <p className="mt-6 leading-relaxed text-mist">
                Unified by that mission, our team brings scientific rigour, operational mastery and an unwavering commitment to excellence — the foundation on which Supremo Nutrition continues to grow as a trusted name in nutraceuticals.
              </p>
              <ButtonLink href="/shop" className="mt-8">Explore the range <ArrowRight className="size-4" /></ButtonLink>
            </div>
          </div>
        </Reveal>
      </section>

      {/* offices */}
      <section className="container-x py-16">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="h-display text-4xl sm:text-5xl">Where we <span className="spectrum-text">work</span></h2>
          <p className="flex items-center gap-2 text-sm text-mist"><Globe2 className="size-4" /> Headquartered in London</p>
        </Reveal>
        <Stagger className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[{ key: "uk", country: "United Kingdom", city: "London · Head office", address: settings.address, phone: settings.supportPhone, image: "/pages/office-uk.webp" }, ...offices].map((o) => (
            <StaggerItem key={o.key}>
              <div className="group overflow-hidden rounded-3xl border border-white/[0.06] bg-graphite">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image src={o.image} alt={o.country} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-graphite to-transparent" />
                </div>
                <div className="p-5">
                  <p className="font-display text-lg font-extrabold uppercase">{o.country}</p>
                  <p className="text-xs text-flame">{o.city}</p>
                  <p className="mt-3 text-sm leading-relaxed text-mist">{o.address}</p>
                  <a href={`tel:${o.phone.replace(/[^\d+]/g, "")}`} className="mt-2 block text-sm font-semibold hover:text-flame">{o.phone}</a>
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </div>
  );
}
