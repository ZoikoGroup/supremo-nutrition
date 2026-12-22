"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Ban, Check, Printer, RefreshCcw, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { cancelOrder, requestReturn } from "@/app/actions/store";
import { FieldError } from "@/components/auth/fields";
import { QtyStepper } from "@/components/store/cart-drawer";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/ui/product-image";
import type { Order } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";
import { useCart } from "@/store/cart";
import { Dialog } from "./dialog";

export const RETURN_REASONS = ["Damaged or faulty", "Wrong item received", "Changed my mind (unopened)", "Arrived too late", "Other"];

/** Action bar on the order detail page. */
export function OrderActions({ order }: { order: Order }) {
  return (
    <div className="flex flex-wrap gap-2.5 print:hidden">
      <BuyAgainButton order={order} />
      {order.canReturn && <ReturnButton order={order} />}
      {order.canCancel && <CancelButton orderNumber={order.orderNumber} />}
      <Button variant="ghost" size="sm" onClick={() => window.print()}>
        <Printer className="size-4" /> Invoice
      </Button>
    </div>
  );
}

function BuyAgainButton({ order }: { order: Order }) {
  const add = useCart((s) => s.add);
  const lines = order.items.filter((i) => i.variantId && i.productId);
  if (!lines.length) return null;

  function buyAgain() {
    lines.forEach((i, idx) =>
      add(
        {
          variantId: i.variantId!,
          productId: i.productId!,
          slug: i.slug ?? "",
          name: i.name,
          variantName: i.variantName ?? "",
          price: i.price,
          image: i.image,
          stock: 20,
        },
        i.quantity,
        idx === lines.length - 1,
      ),
    );
    toast.success(`${lines.length} item${lines.length === 1 ? "" : "s"} added to your bag`, {
      description: "Prices and stock are re-checked at checkout.",
    });
  }

  return (
    <Button size="sm" onClick={buyAgain}>
      <RefreshCcw className="size-4 transition-transform duration-500 group-hover/btn:rotate-180" /> Buy again
    </Button>
  );
}

function CancelButton({ orderNumber }: { orderNumber: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  function confirm() {
    start(async () => {
      const res = await cancelOrder(orderNumber, reason.trim() || undefined);
      if (res.ok) {
        toast.success("Order cancelled", { description: "Any payment taken will be refunded to your original method." });
        setOpen(false);
        router.refresh();
      } else toast.error(res.error);
    });
  }

  return (
    <>
      <Button variant="danger" size="sm" onClick={() => setOpen(true)}>
        <Ban className="size-4" /> Cancel order
      </Button>
      <Dialog
        open={open}
        onClose={() => !pending && setOpen(false)}
        tone="danger"
        size="sm"
        title="Cancel this order?"
        description={`Order #${orderNumber} will be cancelled and won't be shipped. This can't be undone.`}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Keep order
            </Button>
            <Button variant="danger" className="bg-danger text-night hover:bg-danger/85" onClick={confirm} loading={pending}>
              Yes, cancel it
            </Button>
          </>
        }
      >
        <label htmlFor="cancel-reason" className="label">
          Reason (optional)
        </label>
        <textarea
          id="cancel-reason"
          className="input min-h-24 resize-none"
          maxLength={255}
          placeholder="e.g. Ordered the wrong flavour"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </Dialog>
    </>
  );
}

function ReturnButton({ order }: { order: Order }) {
  const returnable = order.items.filter((i) => i.quantity - i.returnedQuantity > 0);
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState<{ items?: string; reason?: string; details?: string }>({});
  const [pending, start] = useTransition();
  const router = useRouter();

  const selected = Object.entries(qty).filter(([, q]) => q > 0);
  const estimate = selected.reduce((n, [id, q]) => n + (order.items.find((i) => i.id === id)?.price ?? 0) * q, 0);
  const adjusted = order.discount && order.subtotal ? Math.round((estimate * (order.subtotal - order.discount)) / order.subtotal) : estimate;

  function toggle(id: string, max: number) {
    setQty((s) => ({ ...s, [id]: s[id] ? 0 : max }));
    setErrors((e) => ({ ...e, items: undefined }));
  }

  function submit() {
    const fe: typeof errors = {};
    if (!selected.length) fe.items = "Choose at least one item to return";
    if (!reason) fe.reason = "Choose a reason";
    if (reason === "Other" && details.trim().length < 5) fe.details = "Tell us a little more";
    setErrors(fe);
    if (Object.keys(fe).length) return;
    start(async () => {
      const res = await requestReturn(order.orderNumber, {
        items: selected.map(([orderItemId, quantity]) => ({ orderItemId, quantity })),
        reason,
        details: details.trim() || undefined,
      });
      if (res.ok) {
        toast.success("Return requested", { description: "We'll email you within 1 working day with next steps." });
        setOpen(false);
        setQty({});
        setReason("");
        setDetails("");
        router.refresh();
      } else toast.error(res.error);
    });
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <RotateCcw className="size-4" /> Request a return
      </Button>
      <Dialog
        open={open}
        onClose={() => !pending && setOpen(false)}
        size="lg"
        title="Request a return"
        description="Select the items and quantities you'd like to send back."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button onClick={submit} loading={pending}>
              Submit request
            </Button>
          </>
        }
      >
        <div className="space-y-6">
          <div>
            <ul className="space-y-2.5">
              {returnable.map((i) => {
                const max = i.quantity - i.returnedQuantity;
                const q = qty[i.id] ?? 0;
                const on = q > 0;
                return (
                  <li
                    key={i.id}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border p-3 transition-colors",
                      on ? "border-flame/50 bg-flame/[0.06]" : "border-white/[0.06] bg-coal",
                    )}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      aria-label={`Return ${i.name}`}
                      onClick={() => toggle(i.id, max)}
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-lg border transition-all",
                        on ? "border-flame bg-flame text-night" : "border-white/20 text-transparent hover:border-white/40",
                      )}
                    >
                      <Check className="size-3.5" strokeWidth={3.5} />
                    </button>
                    <div className="stage relative size-14 shrink-0 overflow-hidden rounded-xl">
                      <ProductImage src={i.image} alt={i.name} fill sizes="56px" className="p-1" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-semibold text-bone">{i.name}</p>
                      <p className="text-xs text-smoke">
                        {i.variantName ? `${i.variantName} · ` : ""}
                        {formatPrice(i.price)} · up to {max}
                      </p>
                    </div>
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                          <QtyStepper value={q} max={max} onChange={(v) => setQty((s) => ({ ...s, [i.id]: Math.max(1, Math.min(max, v)) }))} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
            <FieldError message={errors.items} />
          </div>

          <div>
            <p className="label">Reason</p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Return reason">
              {RETURN_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={reason === r}
                  onClick={() => {
                    setReason(r);
                    setErrors((e) => ({ ...e, reason: undefined }));
                  }}
                  className={cn(
                    "rounded-full border px-3.5 py-2 text-xs font-semibold transition-all",
                    reason === r ? "border-flame bg-flame text-night" : "border-white/10 text-mist hover:border-white/30 hover:text-bone",
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
            <FieldError message={errors.reason} />
          </div>

          <div>
            <label htmlFor="return-details" className="label">
              Details {reason !== "Other" && <span className="font-normal text-smoke">(optional)</span>}
            </label>
            <textarea
              id="return-details"
              className="input min-h-24 resize-none"
              maxLength={1000}
              placeholder="Anything that helps us sort it quickly — e.g. photos available, batch number…"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
            <FieldError message={errors.details} />
          </div>

          <AnimatePresence initial={false}>
            {selected.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-center justify-between rounded-2xl bg-coal px-4 py-3 text-sm">
                  <span className="text-mist">Estimated refund{order.discount ? " (after discount)" : ""}</span>
                  <span className="font-display text-lg font-extrabold tabular-nums text-volt">{formatPrice(adjusted)}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Dialog>
    </>
  );
}
