import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Facebook, Instagram, TikTok, XLogo, Youtube } from "@/components/ui/social-icons";
import { Logo } from "@/components/ui/logo";
import { policyLinks } from "@/lib/site";
import type { Category, StoreSettings } from "@/lib/types";
import { NewsletterForm } from "./newsletter-form";

const socials = [
  { key: "instagram", Icon: Instagram, label: "Instagram" },
  { key: "facebook", Icon: Facebook, label: "Facebook" },
  { key: "youtube", Icon: Youtube, label: "YouTube" },
  { key: "x", Icon: XLogo, label: "X" },
  { key: "tiktok", Icon: TikTok, label: "TikTok" },
];

export function Footer({ settings, categories }: { settings: StoreSettings; categories: Category[] }) {
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-white/10 bg-coal">
      <div className="spectrum absolute inset-x-0 top-0 h-px opacity-70" />
      <div className="container-x relative">
        <div className="grid gap-10 border-b border-white/10 py-14 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow mb-3">The Supremo list</p>
            <h2 className="h-display text-4xl sm:text-5xl">
              Nutrition tips. <span className="spectrum-text">First dibs.</span>
            </h2>
            <p className="mt-3 max-w-md text-sm text-mist">
              New launches, stack guides and members-only offers. No spam — unsubscribe any time.
            </p>
          </div>
          <div className="lg:justify-self-end">
            <NewsletterForm />
          </div>
        </div>

        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-mist">
              Clean, research-backed supplements — HACCP-certified, non-GMO and free from unnecessary additives.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-mist">
              <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-flame" />{settings.address}</li>
              <li className="flex gap-3"><Phone className="size-4 shrink-0 text-flame" /><a href={`tel:${settings.supportPhone.replace(/\s/g, "")}`} className="hover:text-bone">{settings.supportPhone}</a></li>
              <li className="flex gap-3"><Mail className="size-4 shrink-0 text-flame" /><a href={`mailto:${settings.supportEmail}`} className="hover:text-bone">{settings.supportEmail}</a></li>
            </ul>
            <div className="mt-6 flex gap-2">
              {socials.map(({ key, Icon, label }) =>
                settings.social?.[key] ? (
                  <a key={key} href={settings.social[key]} target="_blank" rel="noopener noreferrer" aria-label={label}
                    className="grid size-10 place-items-center rounded-full border border-white/10 text-mist transition-all hover:-translate-y-0.5 hover:border-flame hover:text-flame">
                    <Icon className="size-4" />
                  </a>
                ) : null,
              )}
            </div>
          </div>
          <FooterCol title="Shop" className="lg:col-span-3"
            links={[...categories.map((c) => ({ label: c.name, href: `/shop?category=${c.slug}` })), { label: "Offers", href: "/offers" }]} />
          <FooterCol title="Company" className="lg:col-span-2"
            links={[
              { label: "About Supremo", href: "/about" },
              { label: "Our team", href: "/our-team" },
              { label: "Journal", href: "/blog" },
              { label: "Become a distributor", href: "/distributor" },
              { label: "Introducer scheme", href: "/introducer" },
            ]} />
          <FooterCol title="Help" className="lg:col-span-3"
            links={[
              { label: "Contact us", href: "/contact" },
              { label: "Track an order", href: "/account/orders" },
              { label: "FAQs", href: "/pages/faq" },
              ...policyLinks,
            ]} />
        </div>

        <div className="flex flex-col gap-4 border-t border-white/10 py-6 text-xs text-smoke md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Supremo Nutrition, a trading name of Zoiko Healthcare Inc. All prices include VAT.</p>
          <p className="max-w-xl md:text-right">
            Food supplements should not replace a varied, balanced diet and healthy lifestyle. Do not exceed the recommended daily dose.
          </p>
        </div>
      </div>
      <div aria-hidden className="pointer-events-none relative select-none overflow-hidden">
        <div className="footer-glow absolute inset-x-0 top-0 h-px" />
        <p className="footer-mark text-center font-display text-[22vw] font-black uppercase leading-[0.78]" style={{ fontStretch: "75%" }}>
          Supremo
        </p>
        <p className="footer-mark-outline absolute inset-0 text-center font-display text-[22vw] font-black uppercase leading-[0.78]" style={{ fontStretch: "75%" }}>
          Supremo
        </p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links, className }: { title: string; links: { label: string; href: string }[]; className?: string }) {
  return (
    <div className={className}>
      <p className="eyebrow mb-4">{title}</p>
      <ul className="space-y-2.5">
        {links.map((l) => (
          <li key={l.href + l.label}>
            <Link href={l.href} className="text-sm text-mist transition-colors hover:text-bone">{l.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
