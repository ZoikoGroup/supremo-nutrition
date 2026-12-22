"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/** One buyable variant as the bag shows it. Prices here are for display; the API re-prices at checkout. */
export type CartProduct = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  variantName: string;
  price: number; // pence
  compareAtPrice?: number | null;
  image: string;
  stock: number;
};

export type CartItem = CartProduct & { quantity: number };

type CartState = {
  items: CartItem[];
  open: boolean;
  coupon: string | null;
  bump: number; // increments on add — drives the badge animation
  lastAdded: CartItem | null;
  add: (p: CartProduct, qty?: number, openDrawer?: boolean) => void;
  remove: (variantId: string) => void;
  setQty: (variantId: string, qty: number) => void;
  replace: (items: CartItem[]) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  setCoupon: (code: string | null) => void;
};

const MAX_PER_LINE = 20;
const cap = (q: number, stock: number) => Math.max(0, Math.min(q, stock || MAX_PER_LINE, MAX_PER_LINE));

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      open: false,
      coupon: null,
      bump: 0,
      lastAdded: null,
      add: (p, qty = 1, openDrawer = true) =>
        set((s) => {
          const existing = s.items.find((i) => i.variantId === p.variantId);
          const items = existing
            ? s.items.map((i) =>
                i.variantId === p.variantId ? { ...i, ...p, quantity: cap(i.quantity + qty, p.stock) } : i,
              )
            : [...s.items, { ...p, quantity: cap(qty, p.stock) }];
          const line = items.find((i) => i.variantId === p.variantId) ?? null;
          return { items, open: openDrawer || s.open, bump: s.bump + 1, lastAdded: line };
        }),
      remove: (variantId) => set((s) => ({ items: s.items.filter((i) => i.variantId !== variantId) })),
      setQty: (variantId, qty) =>
        set((s) => ({
          items: s.items
            .map((i) => (i.variantId === variantId ? { ...i, quantity: cap(qty, i.stock) } : i))
            .filter((i) => i.quantity > 0),
        })),
      replace: (items) => set({ items }),
      clear: () => set({ items: [], coupon: null }),
      setOpen: (open) => set({ open }),
      setCoupon: (coupon) => set({ coupon }),
    }),
    {
      name: "sn-cart",
      version: 1,
      partialize: (s) => ({ items: s.items, coupon: s.coupon }),
    },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);
export const cartSubtotal = (items: CartItem[]) => items.reduce((n, i) => n + i.price * i.quantity, 0);
export const cartLines = (items: CartItem[]) => items.map((i) => ({ variantId: i.variantId, quantity: i.quantity }));
