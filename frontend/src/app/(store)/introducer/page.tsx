import type { Metadata } from "next";
import Image from "next/image";
import { ArrowDown, Check, Coins } from "lucide-react";
import { PageHero } from "@/components/pages/page-hero";
import { PartnerForm } from "@/components/pages/partner-form";
import { ButtonLink } from "@/components/ui/button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";

export const metadata: Metadata = {
  title: "Business introducer scheme",
  description:
    "Help Supremo Nutrition expand in the health supplements market. Introduce partners, earn great commissions and get full marketing support.",
  alternates: { canonical: "/introducer" },
};

const KIT = ["Corporate presentation", "Corporate video", "Products executive summary", "Customer reviews", "Website & social media support"];

const STORIES = [
  {
    image: "/pages/introducer-1.webp",
    title: "Flourish your opportunities",
    body: "Introduce and grow with a private-label dietary supplement supplier. We help communities achieve their health and fitness goals with high-quality vegan supplements and premium fitness & nutrition products for men and women.",
  },
  {
    image: "/pages/introducer-2.webp",
    title: "Open new doors",
    body: "Our products are crafted with meticulous research and care, following strict quality standards. Build your own team and extend your business alongside a brand that values accountability and transparency.",
  },
  {
    image: "/pages/introducer-3.webp",
    title: "A brand people can trust",
    body: "Supremo Nutrition is trusted by athletes and fitness enthusiasts. We believe in quality over quantity, and work tirelessly to make sure our supplements are safe and effective.",
  },
  {
    image: "/pages/introducer-4.webp",
    title: "Top-quality supplements",
    body: "Our mission is to help clients reach their health and fitness targets with high-quality products, service and support — making us a trustworthy partner on the journey.",
  },
];

export default function IntroducerPage() {
  return (
    <div className="pb-24">
      <PageHero
        eyebrow="Business introducer scheme"
        title={<>Introduce. Connect. <span className="spectrum-text">Earn.</span></>}
        sub="We're looking for Business Introducers to help us expand our share of the nutrition and health supplements market."
        image="/pages/introducer-hero.webp"
        position="object-[60%_center]"
      >
        <ButtonLink href="#apply" size="lg">Become an introducer <ArrowDown className="size-4" /></ButtonLink>
      </PageHero>

      <section className="container-x grid gap-12 py-20 lg:grid-cols-[1.2fr_1fr]">
        <Reveal>
          <p className="eyebrow mb-4 flex items-center gap-2"><Coins className="size-4 text-sun" /> Great commissions</p>
          <h2 className="h-display text-4xl sm:text-5xl">An opportunity for <span className="spectrum-text">entrepreneurial</span> people.</h2>
          <p className="mt-6 leading-relaxed text-mist">
            As a Business Introducer for Supremo Nutrition, you&apos;ll help your community discover quality fitness and health supplements — while working with key decision-makers in the food supplement industry and showcasing our products and services.
          </p>
          <p className="mt-4 leading-relaxed text-mist">
            Take the plunge into business ownership. Start taking control of your future and grow with us as we reach new heights.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="card p-8">
            <p className="font-display text-xl font-extrabold uppercase">Your introducer kit</p>
            <p className="mt-2 text-sm text-mist">Everything you need, so you can focus on growing your career.</p>
            <ul className="mt-6 space-y-3">
              {KIT.map((k) => (
                <li key={k} className="flex items-center gap-3 text-sm">
                  <span className="grid size-6 place-items-center rounded-full bg-volt/15 text-volt"><Check className="size-3.5" strokeWidth={3} /></span>
                  {k}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

      <section className="container-x py-8">
        <Stagger className="grid gap-5 md:grid-cols-2">
          {STORIES.map((s) => (
            <StaggerItem key={s.title}>
              <article className="group grid h-full overflow-hidden rounded-[1.75rem] border border-white/[0.06] bg-graphite sm:grid-cols-[1fr_1.1fr]">
                <div className="relative aspect-[3/2] overflow-hidden bg-white sm:aspect-auto">
                  <Image src={s.image} alt="" fill sizes="(min-width:768px) 25vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                </div>
                <div className="p-7">
                  <h3 className="font-display text-xl font-extrabold uppercase">{s.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-mist">{s.body}</p>
                </div>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="container-x py-12">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.06] bg-white">
            <div className="grid items-center lg:grid-cols-2">
              <div className="relative aspect-[3/2]"><Image src="/pages/introducer-5.webp" alt="Vegan, non-GMO, GMP, ISO and HACCP certifications" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" /></div>
              <div className="bg-night p-8 sm:p-12 lg:h-full lg:content-center">
                <h2 className="h-display text-3xl sm:text-4xl">Certified quality, <span className="spectrum-text">every batch.</span></h2>
                <p className="mt-4 leading-relaxed text-mist">Vegan-friendly formulas made with non-GMO ingredients, in GMP, ISO and HACCP certified facilities — so you can introduce our range with confidence.</p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section id="apply" className="container-x grid scroll-mt-28 gap-12 py-20 lg:grid-cols-[1fr_1.15fr]">
        <Reveal>
          <p className="eyebrow mb-4">Join our introducers</p>
          <h2 className="h-display text-4xl sm:text-5xl">Ready to <span className="spectrum-text">grow with us?</span></h2>
          <p className="mt-6 leading-relaxed text-mist">Tell us a little about yourself and the partners you could introduce. Our team will contact you to talk through the scheme and commission structure.</p>
        </Reveal>
        <Reveal delay={0.1}><PartnerForm scheme="Business Introducer" /></Reveal>
      </section>
    </div>
  );
}
