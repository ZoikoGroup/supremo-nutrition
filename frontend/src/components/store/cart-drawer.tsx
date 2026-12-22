"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { ProductImage } from "@/components/ui/product-image";
import { cartCount, cartSubtotal, useCart } from "@/store/cart";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/utils";

export function FreeShippingMeter({ subtotal }: { subtotal: number }) {
  const left = site.freeShippingThreshold - subtotal;
  const pct = Math.min(100, (subtotal / site.freeShippingThreshold) * 100);
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-[13px] text-mist">
        <Truck className="size-4 text-flame" />
        {left > 0 ? (
          <span>
            Add <b className="text-bone">{formatPrice(left)}</b> for <b className="text-bone">free UK delivery</b>
          </span>
        ) : (
          <span className="font-semibold text-volt">You&apos;ve unlocked free UK delivery</span>
        )}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="spectrum h-full rounded-full"
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { items, open, setOpen, setQty, remove } = useCart();
  const subtotal = cartSubtotal(items);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-night/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            role="dialog"
            aria-label="Your bag"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-white/10 bg-coal"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 34 }}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <h2 className="font-display text-xl font-black uppercase">
                Your bag <span className="text-smoke">({cartCount(items)})</span>
              </h2>
              <button onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full hover:bg-white/5" aria-label="Close bag">
                <X className="size-5" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <motion.div
                  initial={{ scale: 0.8, rotate: -8 }}
                  animate={{ scale: 1, rotate: 0 }}
                  className="mb-6 grid size-20 place-items-center rounded-3xl bg-iron"
                >
                  <ShoppingBag className="size-8 text-flame" />
                </motion.div>
                <p className="font-display text-2xl font-black uppercase">Your bag is empty</p>
                <p className="mt-2 text-sm text-mist">Fuel up — your next PB starts here.</p>
                <ButtonLink href="/shop" className="mt-6" onClick={() => setOpen(false)}>
                  Start shopping
                </ButtonLink>
              </div>
            ) : (
              <>
                <div className="border-b border-white/10 px-6 py-4">
                  <FreeShippingMeter subtotal={subtotal} />
                </div>
                <ul className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
                  <AnimatePresence initial={false}>
                    {items.map((i) => (
                      <motion.li
                        key={i.variantId}
                        layout
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 60, height: 0, marginTop: 0 }}
                        transition={{ duration: 0.3 }}
                        className="flex gap-4 rounded-2xl border border-white/5 bg-graphite p-3"
                      >
                        <Link
                          href={`/product/${i.slug}`}
                          onClick={() => setOpen(false)}
                          className="stage grid size-24 shrink-0 place-items-center rounded-xl"
                        >
                          <ProductImage src={i.image} alt={i.name} width={96} height={96} className="h-20 w-auto" />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link href={`/product/${i.slug}`} onClick={() => setOpen(false)} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-flame">
                                {i.name}
                              </Link>
                              <p className="mt-0.5 text-xs text-smoke">{i.variantName}</p>
                            </div>
                            <button onClick={() => remove(i.variantId)} className="grid size-8 shrink-0 place-items-center rounded-full text-smoke hover:bg-danger/15 hover:text-danger" aria-label={`Remove ${i.name}`}>
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <QtyStepper value={i.quantity} max={Math.min(i.stock, 20)} onChange={(q) => setQty(i.variantId, q)} />
                            <span className="font-display font-extrabold tabular-nums">{formatPrice(i.price * i.quantity)}</span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="space-y-4 border-t border-white/10 px-6 py-5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-mist">Subtotal</span>
                    <span className="font-display text-2xl font-black tabular-nums">{formatPrice(subtotal)}</span>
                  </div>
                  <p className="text-xs text-smoke">VAT included. Delivery and discount codes are applied at checkout.</p>
                  <div className="grid grid-cols-2 gap-3">
                    <ButtonLink href="/cart" variant="outline" onClick={() => setOpen(false)}>
                      View bag
                    </ButtonLink>
                    <ButtonLink href="/checkout" onClick={() => setOpen(false)}>
                      Checkout
                    </ButtonLink>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function QtyStepper({ value, max, onChange, size = "sm" }: { value: number; max: number; onChange: (v: number) => void; size?: "sm" | "lg" }) {
  const h = size === "lg" ? "h-14" : "h-9";
  const w = size === "lg" ? "w-12" : "w-8";
  return (
    <div className={`inline-flex items-center rounded-full border border-white/10 bg-night ${h}`}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        className={`grid ${w} h-full place-items-center rounded-l-full text-mist hover:text-bone disabled:opacity-30`}
        disabled={value <= (size === "lg" ? 1 : 0)}
        aria-label="Decrease quantity"
      >
        <Minus className="size-3.5" />
      </button>
      <motion.span key={value} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-7 text-center text-sm font-bold tabular-nums">
        {value}
      </motion.span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className={`grid ${w} h-full place-items-center rounded-r-full text-mist hover:text-bone disabled:opacity-30`}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
