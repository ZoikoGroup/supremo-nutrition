"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, ArrowRight, Heart, Lock, RotateCcw, ShoppingBag, Trash2, Truck } from "lucide-react";
import { FreeShippingMeter, QtyStepper } from "@/components/store/cart-drawer";
import { useWishlistToggle } from "@/components/store/sync";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Price } from "@/components/ui/misc";
import { ProductImage } from "@/components/ui/product-image";
import { useMounted } from "@/hooks/use-mounted";
import { cartCount, useCart } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";
import { formatPrice } from "@/lib/utils";
import type { Offer } from "@/lib/types";
import { CouponBox, Totals } from "./summary";
import { useQuote } from "./use-quote";

export function CartView({ offers }: { offers: Offer[] }) {
  const mounted = useMounted();
  const { items, coupon, setQty, remove, setCoupon, replace } = useCart();
  const { quote, loading, error } = useQuote(items, { coupon, enabled: mounted });
  const toggleWish = useWishlistToggle();
  const wished = useWishlist((s) => s.ids);

  // keep the bag's display prices and stock in step with the server
  useEffect(() => {
    if (!quote) return;
    const byId = new Map(quote.lines.map((l) => [l.variantId, l]));
    const current = useCart.getState().items;
    const stale = current.some((i) => {
      const l = byId.get(i.variantId);
      return l && (l.price !== i.price || l.stock !== i.stock);
    });
    if (stale)
      replace(current.map((i) => {
        const l = byId.get(i.variantId);
        return l ? { ...i, price: l.price, compareAtPrice: l.compareAtPrice, stock: l.stock, quantity: Math.min(i.quantity, Math.max(l.stock, 1)) } : i;
      }));
  }, [quote, replace]);

  if (!mounted)
    return (
      <div className="container-x py-16">
        <div className="skeleton h-12 w-56" />
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_400px]">
          <div className="space-y-4">{Array.from({ length: 3 }, (_, i) => <div key={i} className="skeleton h-32 rounded-3xl" />)}</div>
          <div className="skeleton h-80 rounded-3xl" />
        </div>
      </div>
    );

  if (!items.length)
    return (
      <div className="container-x py-24">
        <EmptyState
          icon={<ShoppingBag className="size-8" />}
          title="Your bag is empty"
          body="Fuel up — explore clean, research-backed formulas for performance, recovery and everyday health."
          action={<ButtonLink href="/shop" size="lg">Shop all products <ArrowRight className="size-4" /></ButtonLink>}
        />
      </div>
    );

  const count = cartCount(items);
  const couponError = quote?.couponError ?? null;

  return (
    <div className="container-x py-12 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="h-display text-4xl sm:text-6xl">Your bag <span className="text-smoke">({count})</span></h1>
        <Link href="/shop" className="text-sm font-semibold text-mist hover:text-bone">Continue shopping</Link>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_400px] lg:gap-12">
        <div>
          <FreeShippingMeter subtotal={quote ? quote.subtotal - quote.discount : items.reduce((n, i) => n + i.price * i.quantity, 0)} />

          {quote?.issues.length ? (
            <div role="alert" className="mt-4 space-y-1 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
              {quote.issues.map((m) => <p key={m} className="flex gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> {m}</p>)}
            </div>
          ) : null}
          {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}

          <ul className="mt-6 divide-y divide-white/[0.06] rounded-3xl border border-white/[0.06] bg-graphite">
            <AnimatePresence initial={false}>
              {items.map((i) => (
                <motion.li
                  key={i.variantId}
                  layout
                  exit={{ opacity: 0, height: 0, transition: { duration: 0.25 } }}
                  className="flex gap-4 overflow-hidden p-4 sm:gap-6 sm:p-6"
                >
                  <Link href={`/product/${i.slug}`} className="stage relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl sm:size-32">
                    <ProductImage src={i.image} alt={i.name} fill sizes="128px" className="object-contain p-2" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/product/${i.slug}`} className="font-display text-lg font-extrabold leading-tight hover:text-flame">{i.name}</Link>
                        <p className="mt-1 text-sm text-smoke">{i.variantName}</p>
                      </div>
                      <p className="font-display text-lg font-extrabold tabular-nums">{formatPrice(i.price * i.quantity)}</p>
                    </div>
                    {i.quantity > 1 && <Price price={i.price} compareAt={i.compareAtPrice} size="sm" className="mt-1 opacity-70" />}
                    {i.stock > 0 && i.stock <= 5 && <p className="mt-1 text-xs font-semibold text-warning">Only {i.stock} left</p>}
                    <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-4">
                      <QtyStepper value={i.quantity} max={Math.min(i.stock || 20, 20)} onChange={(q) => setQty(i.variantId, q)} />
                      <button
                        onClick={() => {
                          if (!wished.includes(i.productId)) toggleWish(i.productId, i.name);
                          remove(i.variantId);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-smoke hover:text-berry"
                      >
                        <Heart className="size-3.5" /> Save for later
                      </button>
                      <button onClick={() => remove(i.variantId)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-smoke hover:text-danger">
                        <Trash2 className="size-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          {offers.length > 0 && !quote?.coupon && (
            <div className="mt-8">
              <p className="eyebrow mb-3">Available offers</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {offers.map((o) => (
                  <button
                    key={o.code}
                    onClick={() => setCoupon(o.code)}
                    className="spectrum-border group rounded-2xl p-4 text-left transition-transform hover:-translate-y-0.5"
                  >
                    <p className="font-mono text-sm font-bold tracking-wider">{o.code}</p>
                    <p className="mt-1 text-xs text-mist">{o.description}</p>
                    <p className="mt-3 text-xs font-semibold text-flame group-hover:underline">Apply</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="card space-y-6 p-6">
            <h2 className="font-display text-xl font-extrabold">Order summary</h2>
            <CouponBox
              applied={quote?.coupon ?? null}
              error={coupon && couponError ? couponError : null}
              loading={loading}
              onApply={setCoupon}
            />
            <Totals quote={quote} loading={loading} />
            <ButtonLink href="/checkout" size="lg" className="w-full">
              <Lock className="size-4" /> Secure checkout
            </ButtonLink>
            <ul className="space-y-2 text-xs text-smoke">
              <li className="flex items-center gap-2"><Truck className="size-4" /> Free UK delivery on orders over £40</li>
              <li className="flex items-center gap-2"><RotateCcw className="size-4" /> 14-day returns on unopened products</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
