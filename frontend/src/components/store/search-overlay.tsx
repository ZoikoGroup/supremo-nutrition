"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CornerDownLeft, Loader2, Search, X } from "lucide-react";
import { searchSuggest } from "@/app/actions/store";
import { ProductImage } from "@/components/ui/product-image";
import { useDebounce } from "@/hooks/use-debounce";
import { formatPrice } from "@/lib/utils";
import type { ProductCardData } from "@/lib/types";

const POPULAR = ["Creatine", "BCAA", "Pre-workout", "Testosterone", "Vitamin D3", "Biotin", "Sleep", "Omega"];

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const query = useDebounce(q.trim(), 200);
  const [fetched, setResults] = useState<{ products: ProductCardData[]; categories: { name: string; slug: string }[]; total: number } | null>(null);
  const [pending, start] = useTransition();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (open) {
      setTimeout(() => input.current?.focus(), 60);
      document.body.style.overflow = "hidden";
    } else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const results = query ? fetched : null;

  useEffect(() => {
    if (!query) return;
    start(async () => {
      try {
        setResults(await searchSuggest(query));
        setActive(0);
      } catch {
        setResults({ products: [], categories: [], total: 0 });
      }
    });
  }, [query]);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const onKey = (e: React.KeyboardEvent) => {
    const list = results?.products ?? [];
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, list.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (list[active] && q.trim() === query) go(`/product/${list[active].slug}`);
      else if (q.trim()) go(`/shop?q=${encodeURIComponent(q.trim())}`);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-start justify-center bg-night/80 px-4 pt-[10vh] backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-label="Search"
            className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-coal shadow-2xl"
            initial={{ y: -20, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -10, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-5">
              {pending ? <Loader2 className="size-5 animate-spin text-flame" /> : <Search className="size-5 text-smoke" />}
              <input
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKey}
                placeholder="Search creatine, vitamins, sleep…"
                className="h-16 flex-1 bg-transparent text-lg outline-none placeholder:text-smoke"
                aria-label="Search products"
              />
              <button onClick={onClose} className="grid size-9 place-items-center rounded-full text-smoke hover:bg-white/5" aria-label="Close search">
                <X className="size-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3">
              {!results && (
                <div className="p-3">
                  <p className="eyebrow mb-3">Popular searches</p>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR.map((p) => (
                      <button key={p} onClick={() => setQ(p)} className="rounded-full border border-white/10 px-3.5 py-1.5 text-sm text-mist transition-colors hover:border-flame hover:text-bone">
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {results && results.products.length === 0 && (
                <p className="p-6 text-center text-sm text-mist">
                  No products match “{query}”. Try a goal like <button className="text-flame" onClick={() => setQ("energy")}>energy</button> or{" "}
                  <button className="text-flame" onClick={() => setQ("recovery")}>recovery</button>.
                </p>
              )}
              {results && results.categories.length > 0 && (
                <div className="flex flex-wrap gap-2 p-2">
                  {results.categories.map((c) => (
                    <button key={c.slug} onClick={() => go(`/shop?category=${c.slug}`)} className="rounded-full bg-white/5 px-3 py-1 text-xs font-semibold text-mist hover:text-bone">
                      in {c.name}
                    </button>
                  ))}
                </div>
              )}
              <ul>
                {results?.products.map((p, i) => (
                  <li key={p.id}>
                    <Link
                      href={`/product/${p.slug}`}
                      onClick={onClose}
                      onMouseEnter={() => setActive(i)}
                      className={`flex items-center gap-4 rounded-2xl p-2.5 transition-colors ${i === active ? "bg-white/[0.06]" : ""}`}
                    >
                      <span className="stage grid size-14 shrink-0 place-items-center rounded-xl">
                        <ProductImage src={p.image} alt="" width={56} height={56} className="h-12 w-auto" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{p.name}</span>
                        <span className="block truncate text-xs text-smoke">{p.category?.name}</span>
                      </span>
                      <span className="font-display font-extrabold tabular-nums">{formatPrice(p.price)}</span>
                      {i === active && <CornerDownLeft className="size-4 text-smoke" />}
                    </Link>
                  </li>
                ))}
              </ul>
              {results && results.total > results.products.length && (
                <button
                  onClick={() => go(`/shop?q=${encodeURIComponent(query)}`)}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-white/5 p-3 text-sm font-semibold hover:bg-white/10"
                >
                  See all {results.total} results <ArrowRight className="size-4" />
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
