"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

function useParamNav() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const set = (patch: Record<string, string | null | undefined>, resetPage = true) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === undefined || v === "") sp.delete(k);
      else sp.set(k, v);
    }
    if (resetPage) sp.delete("page");
    const s = sp.toString();
    start(() => router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false }));
  };
  const hrefFor = (patch: Record<string, string | null | undefined>, resetPage = true) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === undefined || v === "") sp.delete(k);
      else sp.set(k, v);
    }
    if (resetPage) sp.delete("page");
    const s = sp.toString();
    return s ? `${pathname}?${s}` : pathname;
  };
  return { params, set, hrefFor, pending };
}

/** Debounced search box bound to a query param (default "q"). */
export function UrlSearch({ param = "q", placeholder = "Search…", className }: { param?: string; placeholder?: string; className?: string }) {
  const { params, set, pending } = useParamNav();
  const current = params.get(param) ?? "";
  const [text, setText] = useState(current);
  const [prev, setPrev] = useState(current);
  if (prev !== current) {
    setPrev(current);
    setText(current);
  }
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const update = (v: string) => {
    setText(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => set({ [param]: v.trim() || null }), 350);
  };
  return (
    <div className={cn("relative min-w-0", className)}>
      {pending ? (
        <Loader2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-flame" />
      ) : (
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-smoke" />
      )}
      <input
        value={text}
        onChange={(e) => update(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-xl border border-white/10 bg-coal pl-9 pr-9 text-[13.5px] text-bone outline-none transition-colors placeholder:text-smoke/70 hover:border-white/20 focus:border-flame focus:ring-4 focus:ring-flame/15"
      />
      {text && (
        <button onClick={() => update("")} className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-smoke hover:text-bone" aria-label="Clear search">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

/** Link-based tabs bound to a query param, with an animated active pill. */
export function UrlTabs({
  param,
  tabs,
  className,
}: {
  param: string;
  tabs: { value: string; label: React.ReactNode; count?: number }[];
  className?: string;
}) {
  const { params, hrefFor } = useParamNav();
  const id = useId();
  const active = params.get(param) ?? "";
  return (
    <div className={cn("flex max-w-full gap-1 overflow-x-auto rounded-xl border border-white/[0.07] bg-coal p-1 scrollbar-none", className)}>
      {tabs.map((t) => {
        const on = active === t.value;
        return (
          <Link
            key={t.value || "all"}
            href={hrefFor({ [param]: t.value || null })}
            scroll={false}
            className={cn(
              "relative inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[12.5px] font-semibold transition-colors",
              on ? "text-bone" : "text-smoke hover:text-bone",
            )}
          >
            {on && (
              <motion.span layoutId={`tabs-${id}`} className="absolute inset-0 rounded-lg border border-white/10 bg-iron" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
            )}
            <span className="relative">{t.label}</span>
            {t.count !== undefined && (
              <span className={cn("relative rounded-md px-1.5 font-mono text-[10.5px] tabular-nums", on ? "bg-flame/20 text-flame" : "bg-white/5 text-smoke")}>{t.count}</span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

export function UrlSelect({
  param,
  options,
  placeholder,
  className,
}: {
  param: string;
  options: { value: string; label: string }[];
  placeholder: string;
  className?: string;
}) {
  const { params, set } = useParamNav();
  return (
    <select
      value={params.get(param) ?? ""}
      onChange={(e) => set({ [param]: e.target.value || null })}
      aria-label={placeholder}
      className={cn("input !h-10 !w-auto !rounded-xl !text-[13px]", className)}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function UrlDateRange({ className }: { className?: string }) {
  const { params, set } = useParamNav();
  const cls = "input !h-10 !w-[150px] !rounded-xl !px-3 !text-[13px] [color-scheme:dark]";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <input type="date" aria-label="From date" value={params.get("from") ?? ""} onChange={(e) => set({ from: e.target.value || null })} className={cls} />
      <span className="text-smoke">–</span>
      <input type="date" aria-label="To date" value={params.get("to") ?? ""} onChange={(e) => set({ to: e.target.value || null })} className={cls} />
    </div>
  );
}

export function Pagination({ page, pageSize, total, className }: { page: number; pageSize: number; total: number; className?: string }) {
  const { hrefFor } = useParamNav();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const nums: (number | "…")[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  const link = (p: number) => hrefFor({ page: p > 1 ? String(p) : null }, false);
  const btn = "grid h-8 min-w-8 place-items-center rounded-lg px-2 text-[12.5px] font-semibold tabular-nums transition-colors";
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[12.5px] text-smoke", className)}>
      <p className="tabular-nums">
        Showing <span className="text-bone">{from}–{to}</span> of <span className="text-bone">{total}</span>
      </p>
      {pages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          {page > 1 ? (
            <Link href={link(page - 1)} className={cn(btn, "text-mist hover:bg-white/5")} aria-label="Previous page">
              <ChevronLeft className="size-4" />
            </Link>
          ) : (
            <span className={cn(btn, "opacity-30")}>
              <ChevronLeft className="size-4" />
            </span>
          )}
          {nums.map((n, i) =>
            n === "…" ? (
              <span key={`e${i}`} className="px-1">
                …
              </span>
            ) : (
              <Link key={n} href={link(n)} className={cn(btn, n === page ? "bg-flame text-night" : "text-mist hover:bg-white/5")} aria-current={n === page ? "page" : undefined}>
                {n}
              </Link>
            ),
          )}
          {page < pages ? (
            <Link href={link(page + 1)} className={cn(btn, "text-mist hover:bg-white/5")} aria-label="Next page">
              <ChevronRight className="size-4" />
            </Link>
          ) : (
            <span className={cn(btn, "opacity-30")}>
              <ChevronRight className="size-4" />
            </span>
          )}
        </nav>
      )}
    </div>
  );
}

/** Toolbar row above a table. */
export function Toolbar({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-3 border-b border-white/[0.05] p-4 sm:flex-row sm:flex-wrap sm:items-center", className)}>{children}</div>;
}
