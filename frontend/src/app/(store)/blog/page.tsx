import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { BlogCard, FeaturedPost } from "@/components/blog/blog-card";
import { EmptyState } from "@/components/ui/misc";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";
import { getBlogCategories, getPosts } from "@/lib/queries";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 9;

export async function generateMetadata({ searchParams }: PageProps<"/blog">): Promise<Metadata> {
  const { category } = await searchParams;
  const cat = typeof category === "string" ? category : undefined;
  return {
    title: cat ? `${cat} articles` : "The Journal — training, nutrition & health",
    description: "Research-backed articles on sports nutrition, supplements, recovery, men's and women's health from the Supremo Nutrition team.",
    alternates: { canonical: cat ? `/blog?category=${encodeURIComponent(cat)}` : "/blog" },
  };
}

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export default async function BlogIndex({ searchParams }: PageProps<"/blog">) {
  const sp = await searchParams;
  const category = one(sp.category);
  const q = one(sp.q);
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const filtered = !!(category || q);

  const [data, categories] = await Promise.all([
    getPosts({ category, q, page, pageSize: PAGE_SIZE + (filtered || page > 1 ? 0 : 1) }),
    getBlogCategories().catch(() => []),
  ]);
  const showFeature = !filtered && page === 1 && data.items.length > 0;
  const [lead, ...rest] = data.items;
  const grid = showFeature ? rest : data.items;
  const pages = Math.max(1, Math.ceil((data.total - (showFeature ? 1 : 0)) / PAGE_SIZE));

  const href = (p: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ category, q, ...p })) if (v !== undefined && v !== "" && !(k === "page" && Number(v) === 1)) u.set(k, String(v));
    const s = u.toString();
    return s ? `/blog?${s}` : "/blog";
  };

  return (
    <div className="relative pb-24">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[480px] opacity-60" style={{ background: "radial-gradient(50% 60% at 20% 0%, rgba(255,91,31,.18), transparent 70%), radial-gradient(40% 50% at 90% 10%, rgba(25,198,255,.12), transparent 70%)" }} />
      <div className="container-x relative pt-14 sm:pt-20">
        <Reveal>
          <p className="eyebrow">The Journal</p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <h1 className="h-display max-w-3xl text-5xl sm:text-7xl">
              Fuel your <span className="spectrum-text">knowledge.</span>
            </h1>
            <form action="/blog" className="relative w-full sm:w-80">
              {category && <input type="hidden" name="category" value={category} />}
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-smoke" />
              <input name="q" defaultValue={q} placeholder="Search articles…" aria-label="Search articles" className="input pl-11" />
            </form>
          </div>
          <p className="mt-5 max-w-xl text-mist">Science-led guides on training, recovery and everyday health — written to help you choose what genuinely works.</p>
        </Reveal>

        <nav aria-label="Article categories" className="scrollbar-none -mx-4 mt-10 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href="/blog" className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors", !category ? "border-bone bg-bone text-night" : "border-white/10 text-mist hover:border-white/30 hover:text-bone")}>All</Link>
          {categories.map((c) => (
            <Link key={c.name} href={href({ category: c.name, q: undefined, page: undefined })} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors", category === c.name ? "border-bone bg-bone text-night" : "border-white/10 text-mist hover:border-white/30 hover:text-bone")}>
              {c.name} <span className="ml-1 text-xs opacity-60">{c.count}</span>
            </Link>
          ))}
        </nav>

        {q && <p className="mt-8 text-sm text-mist">{data.total} result{data.total === 1 ? "" : "s"} for “<b className="text-bone">{q}</b>” · <Link href={href({ q: undefined, page: undefined })} className="text-flame hover:underline">clear</Link></p>}

        {data.items.length === 0 ? (
          <EmptyState className="mt-14" title="No articles found" body="Try another search or category." />
        ) : (
          <>
            {showFeature && lead && <Reveal className="mt-10"><FeaturedPost post={lead} /></Reveal>}
            <Stagger className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {grid.map((p, i) => (
                <StaggerItem key={p.id}><BlogCard post={p} priority={i < 3} /></StaggerItem>
              ))}
            </Stagger>
          </>
        )}

        {pages > 1 && (
          <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-2">
            {page > 1 && <Link href={href({ page: page - 1 })} className="grid size-11 place-items-center rounded-full border border-white/10 hover:border-white/30" aria-label="Previous page"><ChevronLeft className="size-4" /></Link>}
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={href({ page: n })} aria-current={n === page ? "page" : undefined} className={cn("grid size-11 place-items-center rounded-full text-sm font-semibold", n === page ? "bg-bone text-night" : "border border-white/10 text-mist hover:border-white/30")}>{n}</Link>
            ))}
            {page < pages && <Link href={href({ page: page + 1 })} className="grid size-11 place-items-center rounded-full border border-white/10 hover:border-white/30" aria-label="Next page"><ChevronRight className="size-4" /></Link>}
          </nav>
        )}
      </div>
    </div>
  );
}
