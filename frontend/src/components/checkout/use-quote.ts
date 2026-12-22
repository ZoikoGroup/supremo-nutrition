"use client";

import { useEffect, useRef, useState } from "react";
import { getQuote } from "@/app/actions/store";
import { cartLines, type CartItem } from "@/store/cart";
import type { Quote } from "@/lib/types";

/**
 * Live server-side pricing for the bag. The API re-prices every line, applies the coupon and
 * shipping, and reports stock problems — the client never decides the total.
 */
export function useQuote(
  items: CartItem[],
  opts: { coupon?: string | null; shippingMethodId?: string | null; paymentMethod?: "ONLINE" | "COD"; enabled?: boolean } = {},
) {
  const { coupon = null, shippingMethodId = null, paymentMethod = "ONLINE", enabled = true } = opts;
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const key = JSON.stringify([cartLines(items), coupon, shippingMethodId, paymentMethod]);

  useEffect(() => {
    if (!enabled) return;
    const lines = cartLines(items);
    if (!lines.length) return;
    const id = ++seq.current;
    const t = setTimeout(async () => {
      setLoading(true);
      const res = await getQuote({ items: lines, coupon, shippingMethodId, paymentMethod });
      if (id !== seq.current) return; // a newer request superseded this one
      setLoading(false);
      if (res.ok) {
        setQuote(res.data);
        setError(null);
      } else setError(res.error);
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  return { quote: items.length ? quote : null, error, loading };
}
