import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { accentFor } from "@/lib/accents";
import { ProductDetails } from "@/components/product/product-details";
import { ProductHero } from "@/components/product/product-hero";
import { Reviews } from "@/components/product/reviews";
import { SectionHeading } from "@/components/ui/misc";
import { Stagger, StaggerItem } from "@/components/ui/reveal";
import { getSession } from "@/lib/auth";
import { getProduct, getRelated } from "@/lib/queries";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: "Product not found" };
  const description = p.metaDescription || p.shortDescription || p.tagline || `${p.name} by Supremo Nutrition.`;
  return {
    title: p.metaTitle || p.name,
    description: description.slice(0, 160),
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description: description.slice(0, 200), images: p.images.slice(0, 1), type: "website" },
  };
}

/** JSON in a <script> must not be able to close the tag. */
const ld = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const [product, session] = await Promise.all([getProduct(slug), getSession()]);
  if (!product || !product.isActive) notFound();
  const related = await getRelated(slug, 4).catch(() => []);
  const accent = accentFor(product.category?.slug);
  const url = `${site.url}/product/${product.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: product.name,
        description: product.shortDescription || product.tagline || undefined,
        image: product.images.map((i) => (i.startsWith("http") ? i : `${site.url}${i}`)),
        brand: { "@type": "Brand", name: product.brand },
        sku: product.defaultVariant?.sku,
        category: product.category?.name,
        ...(product.reviewCount
          ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount } }
          : {}),
        offers: product.variants.map((v) => ({
          "@type": "Offer",
          sku: v.sku,
          name: v.label,
          price: (v.price / 100).toFixed(2),
          priceCurrency: "GBP",
          availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          { "@type": "ListItem", position: 2, name: "Shop", item: `${site.url}/shop` },
          ...(product.category
            ? [{ "@type": "ListItem", position: 3, name: product.category.name, item: `${site.url}/shop?category=${product.category.slug}` }]
            : []),
          { "@type": "ListItem", position: product.category ? 4 : 3, name: product.name, item: url },
        ],
      },
    ],
  };

  return (
    <div className="relative pb-28 lg:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(jsonLd) }} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[600px] opacity-40" style={{ background: `radial-gradient(60% 50% at 30% 0%, ${accent}33, transparent 70%)` }} />
      <div className="container-x relative pt-6 sm:pt-10">
        <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-1.5 text-xs text-smoke">
          <Link href="/" className="hover:text-bone">Home</Link>
          <ChevronRight className="size-3" />
          <Link href="/shop" className="hover:text-bone">Shop</Link>
          {product.category && (
            <>
              <ChevronRight className="size-3" />
              <Link href={`/shop?category=${product.category.slug}`} className="hover:text-bone">{product.category.name}</Link>
            </>
          )}
          <ChevronRight className="size-3" />
          <span className="text-mist" aria-current="page">{product.name}</span>
        </nav>

        <ProductHero product={product} accent={accent} />
        <ProductDetails product={product} accent={accent} />
        <Reviews product={product} signedIn={!!session} />

        {related.length > 0 && (
          <section className="mt-24 pb-24">
            <SectionHeading eyebrow="Complete the stack" title="You might also like" />
            <Stagger className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {related.map((p) => (
                <StaggerItem key={p.id} className="h-full"><ProductCard product={p} /></StaggerItem>
              ))}
            </Stagger>
          </section>
        )}
      </div>
    </div>
  );
}
