"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { loadServerCart, mergeWishlist, saveServerCart, setWishlisted } from "@/app/actions/store";
import { cartLines, useCart, type CartItem } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";

/** For signed-in shoppers: merges the browser bag/wishlist with the account's, then keeps the server copy
 *  up to date (cross-device bags and abandoned-bag reminders). */
export function AccountSync({ signedIn }: { signedIn: boolean }) {
  const ready = useRef(false);

  useEffect(() => {
    useWishlist.getState().setSignedIn(signedIn);
    if (!signedIn) {
      ready.current = false;
      return;
    }
    let cancelled = false;
    (async () => {
      const [cart, wish] = await Promise.all([loadServerCart(), mergeWishlist(useWishlist.getState().ids)]);
      if (cancelled) return;
      if (wish?.ok) useWishlist.getState().setAll(wish.data);
      if (cart?.ok) {
        const local = useCart.getState().items;
        const merged = new Map<string, CartItem>();
        for (const l of cart.data) merged.set(l.variantId, { ...l });
        for (const l of local) {
          const s = merged.get(l.variantId);
          merged.set(l.variantId, s ? { ...s, quantity: Math.min(Math.max(s.quantity, l.quantity), s.stock) } : l);
        }
        useCart.getState().replace([...merged.values()]);
        await saveServerCart(cartLines([...merged.values()]));
      }
      ready.current = true;
    })();
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  // push bag changes (debounced)
  useEffect(() => {
    if (!signedIn) return;
    let timer: ReturnType<typeof setTimeout>;
    const unsub = useCart.subscribe((s, prev) => {
      if (!ready.current || s.items === prev.items) return;
      clearTimeout(timer);
      timer = setTimeout(() => saveServerCart(cartLines(s.items)), 800);
    });
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [signedIn]);

  return null;
}

/** Heart button behaviour shared by cards and the product page. */
export function useWishlistToggle() {
  const toggle = useWishlist((s) => s.toggle);
  return (productId: string, name: string) => {
    const saved = toggle(productId);
    toast(saved ? "Saved to wishlist" : "Removed from wishlist", { description: name });
    if (useWishlist.getState().signedIn) setWishlisted(productId, saved);
  };
}
