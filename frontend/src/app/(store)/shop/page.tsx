import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { ActiveChips, FilterPanel, MobileFilters, ResultsGrid, ShopProvider, SortSelect } from "@/components/shop/filters";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { ProductImage } from "@/components/ui/product-image";
import { getFacets, getGoals, getProducts } from "@/lib/queries";
import { cn } from "@/lib/utils";

type SP = Record<string, string | string[] | undefined>;
const PAGE_SIZE = 12;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ searchParams }: PageProps<"/shop">): Promise<Metadata> {
  const sp = (await searchParams) as SP;
  const [facets, goals] = await Promise.all([getFacets(), getGoals()]);
  const cat = facets.categories.find((c) => c.slug === one(sp.category));
  const goal = goals.find((g) => g.slug === one(sp.goal));
  const title = cat?.name ?? (goal ? `${goal.name} supplements` : one(sp.q) ? `Search: ${one(sp.q)}` : "Shop all supplements");
  return {
    title,
    description: cat?.description ?? "Shop creatine, BCAAs, pre-workout, men's and women's health, vitamins and wellness supplements. Free UK delivery over £40.",
    alternates: { canonical: cat ? `/shop?category=${cat.slug}` : "/shop" },
    robots: one(sp.q) ? { index: false } : undefined,
  };
}

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const sp = (await searchParams) as SP;
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const flavours = Array.isArray(sp.flavour) ? sp.flavour : sp.flavour ? [sp.flavour] : [];
  const [facets, goals, result] = await Promise.all([
    getFacets(),
    getGoals(),
    getProducts({
      q: one(sp.q),
      category: one(sp.category),
      goal: one(sp.goal),
      min: one(sp.min),
      max: one(sp.max),
      inStock: one(sp.inStock),
      veg: one(sp.veg),
      rating: one(sp.rating),
      sort: one(sp.sort),
      page,
      pageSize: PAGE_SIZE,
      flavour: flavours,
    }),
  ]);
  const cat = facets.categories.find((c) => c.slug === one(sp.category));
  const goal = goals.find((g) => g.slug === one(sp.goal));
  const pages = Math.ceil(result.total / PAGE_SIZE);
  const accent = cat?.accent ?? "#ff5b1f";

  const pageHref = (n: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) (Array.isArray(v) ? v : v ? [v] : []).forEach((x) => p.append(k, x));
    if (n > 1) p.set("page", String(n));
    else p.delete("page");
    return `/shop?${p.toString()}`;
  };

  return (
    <ShopProvider>
      {/* header */}
      <section className="noise relative overflow-hidden border-b border-white/10">
        <div aria-hidden className="absolute inset-0 -z-10" style={{ background: `radial-gradient(50% 90% at 85% 50%, ${accent}2e, transparent 70%)` }} />
        <div className="container-x relative grid items-center gap-6 py-12 md:grid-cols-[1fr_auto] md:py-16">
          <div>
            <nav className="eyebrow mb-4 flex items-center gap-2" aria-label="Breadcrumb">
              <Link href="/" className="hover:text-bone">Home</Link> / <Link href="/shop" className="hover:text-bone">Shop</Link>
              {cat && <> / <span style={{ color: accent }}>{cat.name}</span></>}
            </nav>
            <h1 className="h-display text-5xl sm:text-7xl lg:text-8xl">
              {cat ? cat.name : goal ? goal.name : one(sp.q) ? <>Results for <span className="spectrum-text">“{one(sp.q)}”</span></> : <>Shop <span className="spectrum-text">all</span></>}
            </h1>
            <p className="mt-4 max-w-xl text-mist">
              {cat?.description ?? (goal ? `Formulas chosen to support ${goal.name.toLowerCase()}.` : "Clean, research-backed supplements — free UK delivery over £40.")}
            </p>
          </div>
          {cat?.image && (
            <ProductImage src={cat.image} alt="" width={220} height={260} priority className="hidden h-52 w-auto animate-float drop-shadow-[0_30px_40px_rgba(0,0,0,.6)] md:block" />
          )}
        </div>
        {/* category quick switch */}
        <div className="container-x scrollbar-none flex gap-2 overflow-x-auto pb-6">
          <Link href="/shop" className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-bold", !cat ? "border-bone bg-bone text-night" : "border-white/10 text-mist hover:text-bone")}>All</Link>
          {facets.categories.map((c) => (
            <Link key={c.slug} href={`/shop?category=${c.slug}`}
              className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-colors", cat?.slug === c.slug ? "border-bone bg-bone text-night" : "border-white/10 text-mist hover:text-bone")}>
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      <div className="container-x grid gap-10 py-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2">
            <FilterPanel facets={facets} goals={goals} />
          </div>
        </aside>

        <div>
          <div className="sticky top-16 z-20 -mx-4 mb-6 flex flex-col gap-3 bg-night/85 px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl lg:top-20">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-mist"><b className="text-bone">{result.total}</b> products</p>
              <div className="flex items-center gap-2">
                <MobileFilters facets={facets} goals={goals} total={result.total} />
                <SortSelect />
              </div>
            </div>
            <ActiveChips facets={facets} goals={goals} />
          </div>

          <ResultsGrid>
            {result.items.length === 0 ? (
              <EmptyState
                icon={<SearchX className="size-7" />}
                title="Nothing matches yet"
                body="Try removing a filter or searching for a goal like energy, recovery or sleep."
                action={<ButtonLink href="/shop" variant="outline">Reset filters</ButtonLink>}
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
                {result.items.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i < 3} />
                ))}
              </div>
            )}
          </ResultsGrid>

          {pages > 1 && (
            <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Pagination">
              <PageLink href={pageHref(page - 1)} disabled={page <= 1} label="Previous page"><ChevronLeft className="size-4" /></PageLink>
              {Array.from({ length: pages }, (_, k) => k + 1).map((n) => (
                <Link key={n} href={pageHref(n)} aria-current={n === page ? "page" : undefined}
                  className={cn("grid size-11 place-items-center rounded-full text-sm font-bold tabular-nums transition-colors", n === page ? "bg-bone text-night" : "text-mist hover:bg-white/5")}>
                  {n}
                </Link>
              ))}
              <PageLink href={pageHref(page + 1)} disabled={page >= pages} label="Next page"><ChevronRight className="size-4" /></PageLink>
            </nav>
          )}
        </div>
      </div>
    </ShopProvider>
  );
}

function PageLink({ href, disabled, label, children }: { href: string; disabled: boolean; label: string; children: React.ReactNode }) {
  if (disabled) return <span className="grid size-11 place-items-center rounded-full text-smoke/40">{children}</span>;
  return <Link href={href} aria-label={label} className="grid size-11 place-items-center rounded-full border border-white/10 hover:bg-white/5">{children}</Link>;
}
