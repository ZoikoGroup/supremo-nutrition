import { Hero } from "@/components/home/hero";
import { AthleteSplit, Certifications, JournalSection, PartnerCta } from "@/components/home/lifestyle";
import { TrainingDay, type DayStep } from "@/components/home/training-day";
import { ProductTabs } from "@/components/home/product-tabs";
import { CategoryBento, FormulaSpotlight, GoalGrid, PromoBanners, UspTicker, WhySupremo } from "@/components/home/sections";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/misc";
import { getBanners, getCategories, getGoals, getPosts, getProduct, getProducts, getSettings } from "@/lib/queries";
import { site } from "@/lib/site";

const DAY = [
  { key: "morning", time: "07:00 · Morning", label: "Start strong", slug: "ultimate-amino-acid-multivitamins", color: "#ffc21a", body: "Cover the basics first — a complete amino acid and multivitamin blend to set up the day." },
  { key: "pre", time: "30 min before", label: "Pre-workout", slug: "ultimate-intensive-preworkout-formula", color: "#ff5b1f", body: "Focus, pump and drive for the session ahead." },
  { key: "intra", time: "During training", label: "Intra-workout", slug: "ultimate-bcaa-powder", color: "#19c6ff", body: "Sip BCAAs and electrolytes to keep output high through the final sets." },
  { key: "post", time: "After training", label: "Recover & rebuild", slug: "ultimate-creatine-powder", color: "#7ee03a", body: "Replenish strength stores so tomorrow's session hits as hard as today's." },
  { key: "night", time: "22:00 · Wind down", label: "Sleep & restore", slug: "ultimate-sleep-aid", color: "#9b8cff", body: "Recovery happens overnight. Support deeper, more restful sleep." },
];

export default async function HomePage() {
  const dayProducts = Promise.all(DAY.map((d) => getProduct(d.slug).catch(() => null)));
  const [hero, promos, categories, goals, settings, featured, performance, mens, womens, spotlight, him, her, posts, day] = await Promise.all([
    getBanners("HERO"),
    getBanners("PROMO"),
    getCategories(),
    getGoals(),
    getSettings(),
    getProducts({ featured: true, pageSize: 8 }),
    getProducts({ category: "sports-performance", pageSize: 8 }),
    getProducts({ category: "mens-health", pageSize: 8 }),
    getProducts({ category: "womens-health", pageSize: 8 }),
    getProduct("ultimate-testomaxx"),
    getProduct("ultimate-testo-booster-with-ginseng-extract"),
    getProduct("ultimate-vitawomen"),
    getPosts({ pageSize: 3 }).catch(() => ({ items: [] })),
    dayProducts,
  ]);
  const steps: DayStep[] = DAY.flatMap((d, k) => {
    const product = day[k];
    return product ? [{ key: d.key, time: d.time, label: d.label, body: d.body, color: d.color, product }] : [];
  });

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: site.name,
      url: site.url,
      logo: `${site.url}/brand/icon-512.png`,
      email: settings.supportEmail,
      telephone: settings.supportPhone,
      sameAs: Object.values(settings.social ?? {}).filter(Boolean),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: site.name,
      url: site.url,
      potentialAction: {
        "@type": "SearchAction",
        target: `${site.url}/shop?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Hero slides={hero} stats={settings.homeStats} />
      <UspTicker />
      <CategoryBento categories={categories} />
      <AthleteSplit him={him ?? undefined} her={her ?? undefined} />

      <section className="container-x pb-8">
        <Reveal>
          <SectionHeading
            eyebrow="Most wanted"
            title={<>The <span className="spectrum-text">line-up</span></>}
            sub="Our most-loved formulas, ready to ship from London today."
            className="mb-10"
          />
        </Reveal>
        <ProductTabs
          tabs={[
            { key: "featured", label: "Featured", href: "/shop", products: featured.items },
            { key: "performance", label: "Performance", href: "/shop?category=sports-performance", products: performance.items },
            { key: "men", label: "Men's health", href: "/shop?category=mens-health", products: mens.items },
            { key: "women", label: "Women's health", href: "/shop?category=womens-health", products: womens.items },
          ]}
        />
      </section>

      <TrainingDay steps={steps} />
      <PromoBanners banners={promos} />
      <GoalGrid goals={goals} />
      <Certifications />
      <WhySupremo />
      <FormulaSpotlight product={spotlight} />
      <JournalSection posts={posts.items} />
      <PartnerCta />
    </>
  );
}
