import Link from "next/link";
import { Globe, MapPin } from "lucide-react";
import { Facebook, Instagram, LinkedIn, Pinterest, TikTok, XLogo, Youtube } from "@/components/ui/social-icons";
import { Logo } from "@/components/ui/logo";
import type { Category, StoreSettings } from "@/lib/types";
import { NewsletterForm } from "./newsletter-form";

const socials = [
  { key: "instagram", Icon: Instagram, label: "Instagram" },
  { key: "facebook", Icon: Facebook, label: "Facebook" },
  { key: "tiktok", Icon: TikTok, label: "TikTok" },
  { key: "youtube", Icon: Youtube, label: "YouTube" },
  { key: "pinterest", Icon: Pinterest, label: "Pinterest" },
  { key: "x", Icon: XLogo, label: "X" },
  { key: "linkedin", Icon: LinkedIn, label: "LinkedIn" },
];

type Col = { title: string; links: { label: string; href: string }[] };

const shopBy = (q: string) => `/shop?${q}`;

const ROW_ONE: Col[] = [
  {
    title: "Shop",
    links: [
      { label: "All Products", href: "/shop" },
      { label: "Vitamins & Minerals", href: shopBy("category=vitamins-essentials") },
      { label: "Daily Wellness", href: shopBy("category=daily-wellness") },
      { label: "Men's Health", href: shopBy("category=mens-health") },
      { label: "Women's Health", href: shopBy("category=womens-health") },
    ],
  },
  {
    title: "Shop by Goal",
    links: [
      { label: "Everyday Immunity", href: shopBy("goal=immunity") },
      { label: "Energy & Stamina", href: shopBy("goal=energy") },
      { label: "Strength & Endurance", href: shopBy("goal=performance") },
      { label: "Healthy Aging", href: shopBy("goal=bones-joints") },
    ],
  },
  {
    title: "Sports Nutrition",
    links: [
      { label: "Creatine", href: "/product/ultimate-creatine-powder" },
      { label: "Amino Acids", href: "/product/ultimate-bcaa-powder" },
      { label: "Pre-Workout", href: "/product/ultimate-intensive-preworkout-formula" },
      { label: "Recovery", href: shopBy("goal=recovery") },
    ],
  },
  {
    title: "Science & Quality",
    links: [
      { label: "Ingredient Philosophy", href: "/about" },
      { label: "Quality Standards", href: "/about" },
      { label: "Usage & Safety", href: "/pages/faq" },
      { label: "Certifications", href: "/about" },
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "The Journal", href: "/blog" },
      { label: "Nutrition Guides", href: "/blog" },
      { label: "Articles & Insights", href: "/blog" },
      { label: "FAQs", href: "/pages/faq" },
    ],
  },
  {
    title: "About Us",
    links: [
      { label: "Our Story", href: "/about" },
      { label: "Mission & Vision", href: "/about" },
      { label: "Our Team", href: "/our-team" },
      { label: "Global Presence", href: "/contact" },
    ],
  },
];

const ROW_TWO: Col[] = [
  {
    title: "Partners",
    links: [
      { label: "Become a Distributor", href: "/distributor" },
      { label: "Distributor Application", href: "/distributor-form" },
      { label: "Wholesale Inquiries", href: "/contact" },
      { label: "Introducer Program", href: "/introducer" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Contact Support", href: "/contact" },
      { label: "FAQs", href: "/pages/faq" },
      { label: "Product Inquiries", href: "/contact" },
      { label: "Offers & Codes", href: "/offers" },
    ],
  },
  {
    title: "My Account",
    links: [
      { label: "Sign In", href: "/login" },
      { label: "Manage Account", href: "/account" },
      { label: "Order History", href: "/account/orders" },
      { label: "My Wishlist", href: "/wishlist" },
    ],
  },
  {
    title: "Orders & Delivery",
    links: [
      { label: "Track My Order", href: "/account/orders" },
      { label: "Shipping & Delivery", href: "/pages/shipping-policy" },
      { label: "Returns & Refunds", href: "/pages/returns-policy" },
    ],
  },
  {
    title: "Global Shopping",
    links: [
      { label: "Our Offices", href: "/contact" },
      { label: "Distributor Network", href: "/distributor" },
      { label: "International Inquiries", href: "/contact" },
    ],
  },
  {
    title: "Legal & Privacy",
    links: [
      { label: "Terms & Conditions", href: "/pages/terms" },
      { label: "Privacy Policy", href: "/pages/privacy-policy" },
      { label: "Cookie Policy", href: "/pages/privacy-policy" },
      { label: "Returns Policy", href: "/pages/returns-policy" },
    ],
  },
];

const HEADQUARTERS = [
  { title: "Global Headquarters", lines: ["1401 21st Street, Suite R", "Sacramento, CA 95811", "United States"] },
  { title: "European Headquarters", lines: ["167–169 Great Portland Street", "5th Floor, London W1W 5PF", "United Kingdom"] },
  { title: "Pan-Asian Headquarters", lines: ["17, 2nd Floor, 7th Main Road, II Stage", "Hoysala Nagar, Indiranagar", "Bengaluru North, Karnataka 560038", "India"] },
  { title: "Pan-African Headquarters", lines: ["9th Floor, 5th Street, Sandhurst", "Sandton, Johannesburg,", "Gauteng 2196", "South Africa"] },
];

export function Footer({ settings }: { settings: StoreSettings; categories?: Category[] }) {
  return (
    <footer className="relative mt-24 overflow-hidden bg-coal text-bone">
      <div className="container-x">
        {/* brand + newsletter */}
        <div className="grid gap-10 py-14 lg:grid-cols-[1fr_auto_1fr] lg:gap-14">
          <div>
            <Logo className="h-16 sm:h-20" />
            <p className="mt-8 font-display text-[1.65rem] font-black italic uppercase leading-[1.05] tracking-tight sm:text-4xl lg:whitespace-nowrap lg:text-[1.7rem] xl:text-[2.2rem]">
              It never gets easier.
              <span className="block text-sun">You just get stronger.</span>
            </p>
            <p className="mt-4 max-w-md text-lg leading-snug text-bone/90">
              Premium vitamins, dietary supplements, daily wellness and sports nutrition.
            </p>
            <div className="mt-7 flex flex-wrap gap-x-7 gap-y-4">
              {socials.map(({ key, Icon, label }) =>
                settings.social?.[key] ? (
                  <a key={key} href={settings.social[key]} target="_blank" rel="noopener noreferrer" aria-label={label}
                    className="text-bone transition-all hover:-translate-y-0.5 hover:text-sun">
                    <Icon className="size-8" />
                  </a>
                ) : null,
              )}
            </div>
          </div>
          <div className="hidden w-px bg-white/25 lg:block" />
          <div className="lg:pt-6">
            <h2 className="font-display text-4xl font-black tracking-tight">Stay informed</h2>
            <p className="mt-2 mb-6 max-w-md text-xl leading-snug text-bone/90">Nutrition guides, product updates and brand news.</p>
            <div className="max-w-md">
              <NewsletterForm variant="stacked" />
            </div>
          </div>
        </div>

        <div className="spectrum h-[3px] rounded-full" />
        <LinkRow cols={ROW_ONE} titleClass="text-sun" />
        <div className="h-px bg-white/25" />
        <LinkRow cols={ROW_TWO} titleClass="text-bone" />
      </div>

      {/* headquarters */}
      <div className="bg-graphite">
        <div className="container-x py-12">
          <h2 className="font-display text-3xl font-black tracking-tight text-sun">Zoiko Group Headquarters</h2>
          <div className="mt-7 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
            {HEADQUARTERS.map((hq, i) => (
              <div key={hq.title} className={i > 0 ? "lg:border-l lg:border-white/25 lg:pl-6" : "lg:pr-6"}>
                <p className="flex items-center gap-2 text-lg font-extrabold">
                  <MapPin className="size-6 shrink-0 fill-sun text-graphite" strokeWidth={1.5} />
                  {hq.title}
                </p>
                <address className="mt-3 text-[15px] not-italic leading-relaxed text-bone/90">
                  {hq.lines.map((l) => <span key={l} className="block">{l}</span>)}
                </address>
              </div>
            ))}
          </div>

          <p className="mt-12 text-xl">
            <span className="font-extrabold text-sun">Contact:</span>{" "}
            <a href={`mailto:${settings.supportEmail}`} className="hover:text-sun">{settings.supportEmail}</a>
          </p>

          <div className="spectrum mt-8 h-[3px] rounded-full" />

          <div className="flex flex-col gap-5 pt-8 text-[15px] md:flex-row md:items-center md:justify-between">
            <p className="leading-relaxed text-bone/90">
              © {new Date().getFullYear()} Supremo Nutrition. All rights reserved.
              <span className="block">A brand of Zoiko Healthcare Inc.</span>
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-bone/90 md:gap-x-0">
              <Link href="/pages/privacy-policy" className="hover:text-sun md:pr-6">Cookie Policy</Link>
              <Link href="/pages/terms" className="hover:text-sun md:border-l md:border-white/25 md:px-6">Terms of Use</Link>
              <span className="flex items-center gap-2 md:border-l md:border-white/25 md:pl-6" title="Prices are in pounds sterling">
                <Globe className="size-5" /> UK · GBP · EN
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

function LinkRow({ cols, titleClass }: { cols: Col[]; titleClass: string }) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-10 sm:grid-cols-3 lg:grid-cols-6">
      {cols.map((c) => (
        <div key={c.title}>
          <p className={`mb-4 font-display text-xl font-black leading-tight tracking-tight ${titleClass}`}>{c.title}</p>
          <ul className="space-y-2.5">
            {c.links.map((l) => (
              <li key={l.label}>
                <Link href={l.href} className="text-[15px] text-bone/90 transition-colors hover:text-sun">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
