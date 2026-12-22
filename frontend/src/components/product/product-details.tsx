"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import type { ProductDetail } from "@/lib/types";

type Tab = { key: string; label: string; body: React.ReactNode };

/** Lines ending in ":" in scraped copy are headings — promote them so the prose reads well. */
function toMarkdown(text: string) {
  return text
    .split("\n")
    .map((l) => (/^[A-Z][^.!?]{2,60}:$/.test(l.trim()) ? `### ${l.trim().slice(0, -1)}` : l))
    .join("\n");
}

export function ProductDetails({ product, accent }: { product: ProductDetail; accent: string }) {
  const tabs: Tab[] = [
    {
      key: "about",
      label: "Overview",
      body: (
        <div className="prose-sn max-w-3xl">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{toMarkdown(product.description)}</ReactMarkdown>
        </div>
      ),
    },
  ];
  if (product.howToUse.length)
    tabs.push({
      key: "use",
      label: "How to use",
      body: (
        <ol className="grid gap-4 sm:grid-cols-2">
          {product.howToUse.map((step, i) => (
            <li key={i} className="card flex gap-4 p-5">
              <span className="font-display text-3xl font-black" style={{ color: accent }}>{String(i + 1).padStart(2, "0")}</span>
              <p className="pt-1 text-sm leading-relaxed text-mist">{step}</p>
            </li>
          ))}
        </ol>
      ),
    });
  if (product.ingredients || product.nutrition.length)
    tabs.push({
      key: "ingredients",
      label: "Ingredients",
      body: (
        <div className="grid gap-8 lg:grid-cols-2">
          {product.ingredients && (
            <div>
              <h3 className="eyebrow mb-3">Ingredients</h3>
              <p className="leading-relaxed text-mist">{product.ingredients}</p>
            </div>
          )}
          {product.nutrition.length > 0 && (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <h3 className="font-display font-extrabold">Nutrition facts</h3>
                {product.servingSize && <span className="text-xs text-smoke">Per serving · {product.servingSize}</span>}
              </div>
              <dl className="divide-y divide-white/[0.06]">
                {product.nutrition.map((n) => (
                  <div key={n.label} className="flex justify-between px-5 py-3 text-sm">
                    <dt className="text-mist">{n.label}</dt>
                    <dd className="font-semibold tabular-nums">{n.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      ),
    });
  if (product.faqs.length) tabs.push({ key: "faq", label: "FAQs", body: <Faqs faqs={product.faqs} /> });

  const [active, setActive] = useState(tabs[0].key);
  const current = tabs.find((t) => t.key === active) ?? tabs[0];

  return (
    <section className="mt-24" aria-label="Product details">
      <div role="tablist" className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto border-b border-white/10 px-4 sm:mx-0 sm:px-0">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={t.key === active}
            onClick={() => setActive(t.key)}
            className={cn("relative shrink-0 px-5 py-4 text-sm font-semibold transition-colors", t.key === active ? "text-bone" : "text-smoke hover:text-mist")}
          >
            {t.label}
            {t.key === active && (
              <motion.span layoutId="pdp-tab" className="absolute inset-x-3 -bottom-px h-0.5 rounded-full" style={{ background: accent }} />
            )}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={current.key}
          role="tabpanel"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="pt-10"
        >
          {current.body}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

export function Faqs({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="max-w-3xl divide-y divide-white/[0.08] rounded-3xl border border-white/[0.08] bg-graphite">
      {faqs.map((f, i) => (
        <div key={i}>
          <button
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
            className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-semibold"
          >
            {f.q}
            <ChevronDown className={cn("size-4 shrink-0 text-smoke transition-transform", open === i && "rotate-180")} />
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <p className="px-6 pb-6 text-sm leading-relaxed text-mist">{f.a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
