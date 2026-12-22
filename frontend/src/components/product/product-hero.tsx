"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Clock, Heart, Leaf, RotateCcw, ShieldCheck, ShoppingBag, Truck, Zap } from "lucide-react";
import { toast } from "sonner";
import { QtyStepper } from "@/components/store/cart-drawer";
import { useWishlistToggle } from "@/components/store/sync";
import { Button } from "@/components/ui/button";
import { Pill, Price, Stars } from "@/components/ui/misc";
import { useMounted } from "@/hooks/use-mounted";
import { useCart } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";
import { cn, formatPrice, splitName } from "@/lib/utils";
import type { ProductDetail, Variant } from "@/lib/types";
import { Gallery } from "./gallery";

function dispatchMessage(now: Date) {
  // UK time: orders before 13:00 Mon–Fri ship the same day
  const uk = new Date(now.toLocaleString("en-US", { timeZone: "Europe/London" }));
  const day = uk.getDay();
  const weekday = day >= 1 && day <= 5;
  if (weekday && uk.getHours() < 13) {
    const mins = (13 - uk.getHours()) * 60 - uk.getMinutes();
    return `Order within ${Math.floor(mins / 60)}h ${mins % 60}m for same-day dispatch`;
  }
  return day === 5 || day === 6 || (day === 0) ? "Order now — dispatched Monday" : "Order now — dispatched tomorrow";
}

export function ProductHero({ product, accent }: { product: ProductDetail; accent: string }) {
  const router = useRouter();
  const add = useCart((s) => s.add);
  const mounted = useMounted();
  const saved = useWishlist((s) => s.ids.includes(product.id));
  const toggleWish = useWishlistToggle();
  const [kicker, rest] = splitName(product.name);

  const variants = product.variants;
  const flavours = [...new Set(variants.map((v) => v.flavour).filter(Boolean))] as string[];
  const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))] as string[];
  const [variant, setVariant] = useState<Variant | undefined>(product.defaultVariant ?? variants[0]);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [dispatch, setDispatch] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setDispatch(dispatchMessage(new Date()));
    tick();
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
  }, []);

  const pick = (key: "flavour" | "size", value: string) => {
    const want = { flavour: variant?.flavour, size: variant?.size, [key]: value };
    const match =
      variants.find((v) => v.flavour === want.flavour && v.size === want.size) ??
      variants.find((v) => v[key] === value);
    if (match) {
      setVariant(match);
      setQty(1);
    }
  };

  const available = (key: "flavour" | "size", value: string) =>
    variants.some((v) => v[key] === value && v.stock > 0);

  const stock = variant?.stock ?? 0;
  const perUnit = useMemo(() => {
    const m = variant?.size?.match(/(\d+)\s*(capsules?|tablets?|softgels?)/i);
    return m && variant ? `${formatPrice(Math.round(variant.price / Number(m[1])))} per ${m[2].replace(/s$/i, "").toLowerCase()}` : null;
  }, [variant]);

  const addToBag = (buyNow = false) => {
    if (!variant || stock <= 0) return;
    add(
      {
        variantId: variant.id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        variantName: variant.label,
        price: variant.price,
        compareAtPrice: variant.compareAtPrice,
        image: variant.image || product.images[0],
        stock: variant.stock,
      },
      qty,
      !buyNow,
    );
    if (buyNow) {
      router.push("/checkout");
      return;
    }
    setAdded(true);
    toast.success("Added to bag", { description: `${product.name} · ${variant.label}` });
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <>
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Gallery images={product.images} name={product.name} accent={accent} active={variant?.image} />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            {product.category && (
              <span className="font-mono text-[11px] uppercase tracking-[0.25em]" style={{ color: accent }}>{product.category.name}</span>
            )}
            {product.isVeg && <Pill className="text-volt"><Leaf className="size-3" /> Vegan</Pill>}
            {product.tags.filter((t) => /non gmo|natural/i.test(t)).map((t) => <Pill key={t}>{t}</Pill>)}
          </div>
          <h1 className="h-display mt-4 text-4xl sm:text-5xl lg:text-6xl">
            {kicker && <span className="block text-xl text-smoke sm:text-2xl">{kicker}</span>}
            {rest}
          </h1>
          {product.tagline && <p className="mt-4 text-lg text-mist">{product.tagline}</p>}

          <a href="#reviews" className="mt-4 inline-flex items-center gap-2 text-sm text-mist hover:text-bone">
            <Stars rating={product.rating} />
            {product.reviewCount ? `${product.rating.toFixed(1)} · ${product.reviewCount} review${product.reviewCount > 1 ? "s" : ""}` : "Be the first to review"}
          </a>

          <div className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-1">
            <AnimatePresence mode="wait">
              <motion.div key={variant?.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <Price price={variant?.price ?? product.price} compareAt={variant?.compareAtPrice} size="xl" />
              </motion.div>
            </AnimatePresence>
            {perUnit && <span className="pb-1 text-xs text-smoke">{perUnit}</span>}
          </div>
          <p className="mt-1 text-xs text-smoke">VAT included · Free UK delivery over £40</p>

          {product.shortDescription && <p className="mt-6 leading-relaxed text-mist">{product.shortDescription}</p>}

          {/* variant pickers */}
          {flavours.length > 0 && (
            <Picker label="Flavour" value={variant?.flavour} options={flavours} onPick={(v) => pick("flavour", v)} isAvailable={(v) => available("flavour", v)} />
          )}
          {sizes.length > 0 && (
            <Picker label={/capsule|tablet|softgel/i.test(sizes[0]) ? "Pack size" : "Size"} value={variant?.size} options={sizes} onPick={(v) => pick("size", v)} isAvailable={(v) => available("size", v)} />
          )}

          {/* stock */}
          <div className="mt-6 flex items-center gap-2 text-sm">
            <span className="relative flex size-2.5">
              <span className={cn("absolute inline-flex size-full animate-pulse-ring rounded-full", stock > 10 ? "bg-success" : stock > 0 ? "bg-warning" : "bg-danger")} />
              <span className={cn("relative inline-flex size-2.5 rounded-full", stock > 10 ? "bg-success" : stock > 0 ? "bg-warning" : "bg-danger")} />
            </span>
            {stock > 10 ? <span className="text-mist">In stock — ready to ship</span> : stock > 0 ? <span className="font-semibold text-warning">Only {stock} left in stock</span> : <span className="font-semibold text-danger">Out of stock</span>}
          </div>

          {/* actions */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <QtyStepper size="lg" value={qty} max={Math.max(1, Math.min(stock, 20))} onChange={(q) => setQty(Math.max(1, q))} />
            <Button size="lg" className="min-w-0 flex-1" disabled={stock <= 0} onClick={() => addToBag()}>
              <AnimatePresence mode="wait" initial={false}>
                {added ? (
                  <motion.span key="ok" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} className="flex items-center gap-2">
                    <Check className="size-4" /> Added
                  </motion.span>
                ) : (
                  <motion.span key="add" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} className="flex items-center gap-2">
                    <ShoppingBag className="size-4" /> {stock > 0 ? `Add to bag · ${formatPrice((variant?.price ?? 0) * qty)}` : "Sold out"}
                  </motion.span>
                )}
              </AnimatePresence>
            </Button>
            <button
              onClick={() => toggleWish(product.id, product.name)}
              className={cn("grid size-14 shrink-0 place-items-center rounded-full border transition-colors", mounted && saved ? "border-berry bg-berry/10 text-berry" : "border-white/15 text-mist hover:text-bone")}
              aria-label={mounted && saved ? "Remove from wishlist" : "Save to wishlist"}
              aria-pressed={mounted && saved}
            >
              <Heart className="size-5" fill={mounted && saved ? "currentColor" : "none"} />
            </button>
          </div>
          {stock > 0 && (
            <Button variant="light" size="lg" className="mt-3 w-full" onClick={() => addToBag(true)}>
              <Zap className="size-4" /> Buy it now
            </Button>
          )}

          {dispatch && (
            <p className="mt-5 flex items-center gap-2 rounded-2xl border border-flame/20 bg-flame/[0.07] px-4 py-3 text-sm">
              <Clock className="size-4 shrink-0 text-flame" /> {dispatch}
            </p>
          )}

          <ul className="mt-6 grid grid-cols-3 gap-2 text-center text-[11px] text-mist">
            {[
              { Icon: Truck, t: "Free UK delivery over £40" },
              { Icon: RotateCcw, t: "14-day easy returns" },
              { Icon: ShieldCheck, t: "Secure checkout" },
            ].map(({ Icon, t }) => (
              <li key={t} className="flex flex-col items-center gap-2 rounded-2xl border border-white/[0.06] bg-graphite px-2 py-4">
                <Icon className="size-5 text-bone" /> {t}
              </li>
            ))}
          </ul>

          {product.highlights.length > 0 && (
            <ul className="mt-8 space-y-3">
              {product.highlights.slice(0, 5).map((h) => {
                const [title, ...restText] = h.split(": ");
                return (
                  <li key={h} className="flex gap-3 text-sm">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full" style={{ background: `${accent}26`, color: accent }}>
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                    <span className="text-mist">
                      {restText.length ? <><b className="text-bone">{title}.</b> {restText.join(": ")}</> : h}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* sticky mobile buy bar */}
      <div className="glass fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 px-4 py-3 lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-smoke">{variant?.label}</p>
          <p className="font-display text-lg font-black tabular-nums">{formatPrice(variant?.price ?? product.price)}</p>
        </div>
        <Button disabled={stock <= 0} onClick={() => addToBag()}>
          <ShoppingBag className="size-4" /> {stock > 0 ? "Add to bag" : "Sold out"}
        </Button>
      </div>
    </>
  );
}

function Picker({
  label,
  value,
  options,
  onPick,
  isAvailable,
}: {
  label: string;
  value?: string | null;
  options: string[];
  onPick: (v: string) => void;
  isAvailable: (v: string) => boolean;
}) {
  return (
    <div className="mt-7">
      <p className="mb-3 text-sm">
        <span className="text-smoke">{label}:</span> <b>{value}</b>
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const ok = isAvailable(o);
          const on = o === value;
          return (
            <button
              key={o}
              onClick={() => onPick(o)}
              className={cn(
                "relative rounded-full border px-5 py-2.5 text-sm font-semibold transition-all",
                on ? "border-bone text-night" : "border-white/15 text-mist hover:border-white/40 hover:text-bone",
                !ok && "line-through opacity-50",
              )}
              aria-pressed={on}
            >
              {on && <motion.span layoutId={`pick-${label}`} className="absolute inset-0 rounded-full bg-bone" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
              <span className="relative">{o}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
