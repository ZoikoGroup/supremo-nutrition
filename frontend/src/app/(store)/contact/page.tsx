import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/store/contact-form";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";
import { offices } from "@/lib/site";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Questions about an order, a product or your stack? Get in touch with the Supremo Nutrition team.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const s = await getSettings();
  const cards = [
    { Icon: Mail, label: "Email", value: s.supportEmail, href: `mailto:${s.supportEmail}` },
    { Icon: Phone, label: "Phone", value: s.supportPhone, href: `tel:${s.supportPhone.replace(/\s/g, "")}` },
    { Icon: MapPin, label: "Office", value: s.address },
    { Icon: Clock, label: "Hours", value: "Mon–Fri, 9am–5pm (UK)" },
  ];
  return (
    <>
    <div className="container-x grid gap-14 py-16 sm:py-24 lg:grid-cols-[1fr_1.1fr]">
      <Reveal>
        <p className="eyebrow">Contact</p>
        <h1 className="h-display mt-4 text-5xl sm:text-6xl">Talk to <span className="spectrum-text">the team.</span></h1>
        <p className="mt-6 max-w-md text-mist">Order questions, product advice or wholesale enquiries — we usually reply within one working day.</p>
        <ul className="mt-10 grid gap-3 sm:grid-cols-2">
          {cards.map(({ Icon, label, value, href }) => (
            <li key={label} className="card p-5">
              <Icon className="size-5 text-flame" />
              <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-smoke">{label}</p>
              {href ? <a href={href} className="mt-1 block break-words font-semibold hover:text-flame">{value}</a> : <p className="mt-1 font-semibold">{value}</p>}
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal delay={0.1}>
        <ContactForm />
      </Reveal>
    </div>

    <section className="container-x pb-24">
      <Reveal>
        <h2 className="h-display text-4xl sm:text-5xl">Around <span className="spectrum-text">the world</span></h2>
        <p className="mt-3 text-mist">Our head office is in London, with teams in the US, UAE and India.</p>
      </Reveal>
      <Stagger className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[{ key: "uk", country: "United Kingdom", city: "London · Head office", address: s.address, phone: s.supportPhone, image: "/pages/office-uk.webp" }, ...offices].map((o) => (
          <StaggerItem key={o.key}>
            <div className="group h-full overflow-hidden rounded-3xl border border-white/[0.06] bg-graphite">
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
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {[
          { href: "/distributor", title: "Want to stock Supremo?", body: "Apply to become a distributor" },
          { href: "/introducer", title: "Know potential partners?", body: "Join the business introducer scheme" },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="card group flex items-center justify-between gap-4 p-6 transition-colors hover:border-white/20">
            <span><b className="block font-display text-lg font-extrabold uppercase">{l.title}</b><span className="text-sm text-mist">{l.body}</span></span>
            <ArrowUpRight className="size-5 text-mist transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-bone" />
          </Link>
        ))}
      </div>
    </section>
    </>
  );
}
