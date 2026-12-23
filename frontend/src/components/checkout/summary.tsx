"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Loader2, Tag, X } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";
import type { Quote } from "@/lib/types";

export function Totals({ quote, loading, className }: { quote: Quote | null; loading?: boolean; className?: string }) {
  if (!quote)
    return (
      <div className={cn("space-y-3", className)}>
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-4 w-full" />)}
      </div>
    );
  const rows: [string, number, string?][] = [["Subtotal", quote.subtotal]];
  if (quote.discount) rows.push([quote.coupon ? `Discount (${quote.coupon.code})` : "Discount", -quote.discount, "text-volt"]);
  rows.push(["Delivery", quote.shipping]);
  if (quote.codFee) rows.push(["Cash on delivery fee", quote.codFee]);
  return (
    <dl className={cn("space-y-3 text-sm transition-opacity", loading && "opacity-60", className)}>
      {rows.map(([label, value, tone]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-mist">{label}</dt>
          <dd className={cn("tabular-nums font-semibold", tone)}>
            {label === "Delivery" && value === 0 ? <span className="text-volt">Free</span> : value < 0 ? `−${formatPrice(-value)}` : formatPrice(value)}
          </dd>
        </div>
      ))}
      <div className="flex items-end justify-between gap-4 border-t border-white/10 pt-4">
        <dt className="font-semibold">Total</dt>
        <dd className="text-right">
          <motion.span key={quote.total} initial={{ opacity: 0.4, y: 4 }} animate={{ opacity: 1, y: 0 }} className="block font-display text-3xl font-black tabular-nums">
            {formatPrice(quote.total)}
          </motion.span>
          <span className="text-xs text-smoke">Includes {formatPrice(quote.tax)} VAT</span>
        </dd>
      </div>
    </dl>
  );
}

export function CouponBox({
  applied,
  error,
  onApply,
  loading,
}: {
  applied: Quote["coupon"];
  error: string | null;
  onApply: (code: string | null) => void;
  loading?: boolean;
}) {
  const [code, setCode] = useState("");
  const [open, setOpen] = useState(false);

  if (applied)
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-volt/25 bg-volt/[0.07] px-4 py-3 text-sm">
        <span className="flex items-center gap-2">
          <Tag className="size-4 text-volt" />
          <span><b className="font-mono tracking-wider">{applied.code}</b> {applied.description && <span className="text-mist">· {applied.description}</span>}</span>
        </span>
        <button onClick={() => onApply(null)} aria-label="Remove discount code" className="text-smoke hover:text-bone"><X className="size-4" /></button>
      </div>
    );

  return (
    <div>
      {!open ? (
        <button onClick={() => setOpen(true)} className="flex items-center gap-2 text-sm font-semibold text-mist hover:text-bone">
          <Tag className="size-4" /> Have a discount code?
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim()) onApply(code.trim().toUpperCase());
          }}
          className="flex gap-2"
        >
          <input
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Discount code"
            aria-label="Discount code"
            className="input flex-1 font-mono uppercase tracking-wider"
          />
          <button type="submit" className="rounded-full bg-bone px-5 text-sm font-bold text-night disabled:opacity-50" disabled={!code.trim() || loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : "Apply"}
          </button>
        </form>
      )}
      <AnimatePresence>
        {error && (
          <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 text-xs text-danger" role="alert">
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
