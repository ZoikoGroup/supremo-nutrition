import type { Metadata } from "next";
import { NotFoundView } from "@/components/system/not-found-view";
import { getCategories, getProducts } from "@/lib/queries";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default async function NotFound() {
  // the page must render even when the API is down, so every lookup is optional
  const [products, categories] = await Promise.all([
    getProducts({ sort: "popular", pageSize: 4 }).catch(() => null),
    getCategories().catch(() => []),
  ]);
  const picks = (products?.items ?? []).map((p) => ({ slug: p.slug, name: p.name, image: p.image, price: p.price, category: p.category?.name ?? null }));
  const chips = [
    { href: "/shop", label: "Shop all" },
    ...categories.slice(0, 5).map((c) => ({ href: `/shop?category=${c.slug}`, label: c.name })),
    { href: "/offers", label: "Offers" },
    { href: "/blog", label: "Journal" },
  ];
  return <NotFoundView picks={picks} chips={chips} />;
}
