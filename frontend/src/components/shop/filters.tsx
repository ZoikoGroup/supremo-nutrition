"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Leaf, SlidersHorizontal, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatPrice } from "@/lib/utils";
import type { Facets, Goal } from "@/lib/types";

/* Shared pending state so the grid can dim while new results load. */
const Pending = createContext<{ pending: boolean; push: (p: URLSearchParams) => void }>({ pending: false, push: () => {} });

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const push = (p: URLSearchParams) => {
    p.delete("page");
    start(() => router.push(`${pathname}?${p.toString()}`, { scroll: false }));
  };
  return <Pending.Provider value={{ pending, push }}>{children}</Pending.Provider>;
}

export function useShop() {
  return useContext(Pending);
}

export function ResultsGrid({ children }: { children: React.ReactNode }) {
  const { pending } = useShop();
  return (
    <div className={cn("transition-opacity duration-300", pending && "pointer-events-none opacity-40")} aria-busy={pending}>
      {children}
    </div>
  );
}

function useParams() {
  const sp = useSearchParams();
  const { push } = useShop();
  const set = (key: string, value: string | null) => {
    const p = new URLSearchParams(sp.toString());
    if (value === null || value === "") p.delete(key);
    else p.set(key, value);
    push(p);
  };
  const toggleMulti = (key: string, value: string) => {
    const p = new URLSearchParams(sp.toString());
    const all = p.getAll(key);
    p.delete(key);
    (all.includes(value) ? all.filter((v) => v !== value) : [...all, value]).forEach((v) => p.append(key, v));
    push(p);
  };
  return { sp, set, toggleMulti, push };
}

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "popular", label: "Bestselling" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "name", label: "A–Z" },
];

export function SortSelect() {
  const { sp, set } = useParams();
  return (
    <label className="relative flex items-center gap-2 text-sm">
      <span className="hidden text-smoke sm:inline">Sort</span>
      <select
        value={sp.get("sort") ?? "featured"}
        onChange={(e) => set("sort", e.target.value === "featured" ? null : e.target.value)}
        className="input h-10 w-auto rounded-full py-0 pl-4 text-[13px] font-semibold"
        aria-label="Sort products"
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>
    </label>
  );
}

export function ActiveChips({ facets, goals }: { facets: Facets; goals: Goal[] }) {
  const { sp, set, toggleMulti, push } = useParams();
  const chips: { label: string; clear: () => void }[] = [];
  const cat = facets.categories.find((c) => c.slug === sp.get("category"));
  if (cat) chips.push({ label: cat.name, clear: () => set("category", null) });
  const goal = goals.find((g) => g.slug === sp.get("goal"));
  if (goal) chips.push({ label: goal.name, clear: () => set("goal", null) });
  sp.getAll("flavour").forEach((f) => chips.push({ label: f, clear: () => toggleMulti("flavour", f) }));
  if (sp.get("min") || sp.get("max"))
    chips.push({ label: `£${sp.get("min") ?? 0} – £${sp.get("max") ?? "∞"}`, clear: () => { const p = new URLSearchParams(sp.toString()); p.delete("min"); p.delete("max"); push(p); } });
  if (sp.get("inStock")) chips.push({ label: "In stock", clear: () => set("inStock", null) });
  if (sp.get("veg")) chips.push({ label: "Vegan", clear: () => set("veg", null) });
  if (sp.get("rating")) chips.push({ label: `${sp.get("rating")}★ & up`, clear: () => set("rating", null) });
  if (sp.get("q")) chips.push({ label: `“${sp.get("q")}”`, clear: () => set("q", null) });
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <AnimatePresence initial={false}>
        {chips.map((c) => (
          <motion.button
            layout
            key={c.label}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={c.clear}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 py-1.5 pl-3 pr-2 text-xs font-semibold hover:border-danger/50"
          >
            {c.label} <X className="size-3.5 text-smoke" />
          </motion.button>
        ))}
      </AnimatePresence>
      <button onClick={() => push(new URLSearchParams(sp.get("sort") ? { sort: sp.get("sort")! } : {}))} className="text-xs font-semibold text-flame hover:underline">
        Clear all
      </button>
    </div>
  );
}

function Section({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-white/[0.06] py-5">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-left" aria-expanded={open}>
        <span className="font-display text-sm font-extrabold uppercase tracking-wide">{title}</span>
        <ChevronDown className={cn("size-4 text-smoke transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="pt-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CheckRow({ checked, onClick, children, count }: { checked: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button onClick={onClick} className="group flex w-full items-center gap-3 py-1.5 text-left text-sm" aria-pressed={checked}>
      <span className={cn("grid size-5 shrink-0 place-items-center rounded-md border transition-colors", checked ? "border-flame bg-flame text-night" : "border-white/20 group-hover:border-white/40")}>
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className={cn("flex-1 transition-colors", checked ? "text-bone" : "text-mist group-hover:text-bone")}>{children}</span>
      {count !== undefined && <span className="text-xs text-smoke">{count}</span>}
    </button>
  );
}

function PriceRange({ facets }: { facets: Facets }) {
  const { sp, push } = useParams();
  const lo = Math.floor(facets.priceMin / 100);
  const hi = Math.ceil(facets.priceMax / 100);
  const [min, setMin] = useState(sp.get("min") ?? "");
  const [max, setMax] = useState(sp.get("max") ?? "");
  const urlRange = `${sp.get("min") ?? ""}|${sp.get("max") ?? ""}`;
  const [lastRange, setLastRange] = useState(urlRange);
  if (urlRange !== lastRange) {
    setLastRange(urlRange);
    setMin(sp.get("min") ?? "");
    setMax(sp.get("max") ?? "");
  }
  const apply = () => {
    const p = new URLSearchParams(sp.toString());
    if (min) p.set("min", min); else p.delete("min");
    if (max) p.set("max", max); else p.delete("max");
    push(p);
  };
  return (
    <div>
      <div className="flex items-center gap-2">
        <input className="input h-10 rounded-xl text-sm" inputMode="numeric" placeholder={`£${lo}`} value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} aria-label="Minimum price" />
        <span className="text-smoke">–</span>
        <input className="input h-10 rounded-xl text-sm" inputMode="numeric" placeholder={`£${hi}`} value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} aria-label="Maximum price" />
        <button onClick={apply} className="h-10 shrink-0 rounded-xl bg-white/10 px-3 text-xs font-bold hover:bg-white/15">Go</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {[[0, 15], [15, 20], [20, 25], [25, 50]].map(([a, b]) => (
          <button key={a} onClick={() => { const p = new URLSearchParams(sp.toString()); p.set("min", String(a)); p.set("max", String(b)); push(p); }}
            className={cn("rounded-full border px-3 py-1 text-xs", sp.get("min") === String(a) && sp.get("max") === String(b) ? "border-flame text-bone" : "border-white/10 text-mist hover:text-bone")}>
            {a === 0 ? `Under ${formatPrice(b * 100)}` : `${formatPrice(a * 100)}–${formatPrice(b * 100)}`}
          </button>
        ))}
      </div>
    </div>
  );
}

export function FilterPanel({ facets, goals }: { facets: Facets; goals: Goal[] }) {
  const { sp, set, toggleMulti } = useParams();
  const flavours = sp.getAll("flavour");
  return (
    <div>
      <Section title="Category">
        <CheckRow checked={!sp.get("category")} onClick={() => set("category", null)}>All products</CheckRow>
        {facets.categories.map((c) => (
          <CheckRow key={c.slug} checked={sp.get("category") === c.slug} onClick={() => set("category", sp.get("category") === c.slug ? null : c.slug)} count={c.productCount}>
            {c.name}
          </CheckRow>
        ))}
      </Section>
      <Section title="Goal">
        <div className="flex flex-wrap gap-2">
          {goals.filter((g) => facets.goals.includes(g.slug)).map((g) => (
            <button key={g.slug} onClick={() => set("goal", sp.get("goal") === g.slug ? null : g.slug)}
              className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors", sp.get("goal") === g.slug ? "border-flame bg-flame text-night" : "border-white/10 text-mist hover:border-white/30 hover:text-bone")}>
              {g.name}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Price">
        <PriceRange facets={facets} />
      </Section>
      {facets.flavours.length > 0 && (
        <Section title="Flavour" defaultOpen={false}>
          {facets.flavours.map((f) => (
            <CheckRow key={f} checked={flavours.includes(f)} onClick={() => toggleMulti("flavour", f)}>{f}</CheckRow>
          ))}
        </Section>
      )}
      <Section title="Preferences">
        <CheckRow checked={!!sp.get("inStock")} onClick={() => set("inStock", sp.get("inStock") ? null : "true")}>In stock only</CheckRow>
        <CheckRow checked={!!sp.get("veg")} onClick={() => set("veg", sp.get("veg") ? null : "true")}>
          <span className="flex items-center gap-1.5">Vegan <Leaf className="size-3.5 text-volt" /></span>
        </CheckRow>
        <CheckRow checked={sp.get("rating") === "4"} onClick={() => set("rating", sp.get("rating") === "4" ? null : "4")}>
          <span className="flex items-center gap-1">4 <Star className="size-3.5 text-sun" fill="currentColor" strokeWidth={0} /> & up</span>
        </CheckRow>
      </Section>
    </div>
  );
}

export function MobileFilters({ facets, goals, total }: { facets: Facets; goals: Goal[]; total: number }) {
  const [open, setOpen] = useState(false);
  const sp = useSearchParams();
  const active = ["category", "goal", "min", "inStock", "veg", "rating"].filter((k) => sp.get(k)).length + sp.getAll("flavour").length;
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex h-10 items-center gap-2 rounded-full border border-white/10 px-4 text-[13px] font-semibold lg:hidden">
        <SlidersHorizontal className="size-4" /> Filters
        {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-flame text-[10px] font-black text-night">{active}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-night/70 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div
              className="fixed inset-x-0 bottom-0 z-50 flex max-h-[88vh] flex-col rounded-t-[2rem] border-t border-white/10 bg-coal"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => info.offset.y > 120 && setOpen(false)}
            >
              <div className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-white/20" />
              <div className="flex items-center justify-between px-6 pb-2 pt-4">
                <h2 className="font-display text-xl font-black uppercase">Filters</h2>
                <button onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full hover:bg-white/5" aria-label="Close filters"><X className="size-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto px-6">
                <FilterPanel facets={facets} goals={goals} />
              </div>
              <div className="border-t border-white/10 p-4">
                <Button className="w-full" size="lg" onClick={() => setOpen(false)}>Show {total} products</Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
