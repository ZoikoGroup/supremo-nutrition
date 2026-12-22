"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "@/lib/types";

export type ProductTab = { key: string; label: string; href: string; products: ProductCardData[] };

export function ProductTabs({ tabs }: { tabs: ProductTab[] }) {
  const [active, setActive] = useState(tabs[0]?.key);
  const tab = tabs.find((t) => t.key === active) ?? tabs[0];
  if (!tab) return null;
  return (
    <div>
      <div className="mb-8 flex items-center justify-between gap-4">
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={t.key === active}
              onClick={() => setActive(t.key)}
              className={cn(
                "relative shrink-0 rounded-full px-5 py-2.5 text-[13px] font-bold transition-colors",
                t.key === active ? "text-night" : "text-mist hover:text-bone",
              )}
            >
              {t.key === active && (
                <motion.span layoutId="home-tab" className="absolute inset-0 rounded-full bg-bone" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
              )}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
        <ButtonLink href={tab.href} variant="ghost" size="sm" className="hidden shrink-0 sm:inline-flex">
          View all <ArrowRight className="size-4" />
        </ButtonLink>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={tab.key}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35 }}
          className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
        >
          {tab.products.slice(0, 8).map((p, k) => (
            <motion.div key={p.id} className="h-full" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.05, duration: 0.5 }}>
              <ProductCard product={p} />
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>
      <div className="mt-8 text-center sm:hidden">
        <ButtonLink href={tab.href} variant="outline">View all</ButtonLink>
      </div>
    </div>
  );
}
