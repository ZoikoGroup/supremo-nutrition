"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Pill tabs driven by links (searchParams) with a sliding highlight. */
export function FilterTabs({
  tabs,
  current,
  id = "filter-tabs",
}: {
  tabs: { key: string; label: string; href: string; count?: number }[];
  current: string;
  id?: string;
}) {
  return (
    <div className="scrollbar-none -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="inline-flex gap-1 rounded-full border border-white/[0.06] bg-graphite p-1">
        {tabs.map((t) => {
          const active = t.key === current;
          return (
            <Link
              key={t.key}
              href={t.href}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors",
                active ? "text-night" : "text-mist hover:text-bone",
              )}
            >
              {active && (
                <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-bone" transition={{ type: "spring", stiffness: 420, damping: 36 }} />
              )}
              <span className="relative">{t.label}</span>
              {t.count !== undefined && (
                <span className={cn("relative rounded-full px-1.5 py-0.5 text-[10px] tabular-nums", active ? "bg-night/10" : "bg-white/[0.06]")}>
                  {t.count}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
