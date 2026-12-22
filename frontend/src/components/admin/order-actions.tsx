"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Check, Lock, MessageSquarePlus, RotateCcw, Send, Truck } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { COURIER_TRACKING, COURIERS, nextOrderStatuses, ORDER_FLOW, toDateInput } from "@/lib/admin";
import type { Order } from "@/lib/types";
import { cn, formatPrice, ORDER_STATUS_LABEL } from "@/lib/utils";
import { Checkbox, Field, inputSm, Modal, MoneyInput, Segmented, useConfirm } from "./controls";
import { useMutation } from "./use-mutation";

const revalidate = (n: string) => [`/admin/orders/${n}`, "/admin/orders", "/admin", `/account/orders/${n}`];

export function FulfilmentPanel({ order: o }: { order: Order }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const options = nextOrderStatuses(o.status);
  const [status, setStatus] = useState("");
  const [courier, setCourier] = useState(o.courier ?? "");
  const [tracking, setTracking] = useState(o.trackingNumber ?? "");
  const [trackingUrl, setTrackingUrl] = useState(o.trackingUrl ?? "");
  const [eta, setEta] = useState(toDateInput(o.estimatedDelivery));
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);

  const closed = o.status === "CANCELLED" || o.status === "RETURNED";
  const step = ORDER_FLOW.indexOf(o.status as (typeof ORDER_FLOW)[number]);
  const autoUrl = COURIER_TRACKING[courier] && tracking ? COURIER_TRACKING[courier] + encodeURIComponent(tracking.trim()) : "";

  const submit = async () => {
    const body: Record<string, unknown> = { notifyCustomer: notify };
    if (status) body.status = status;
    if (courier !== (o.courier ?? "")) body.courier = courier;
    if (tracking.trim() !== (o.trackingNumber ?? "")) body.trackingNumber = tracking.trim();
    const url = trackingUrl.trim() || autoUrl;
    if (url !== (o.trackingUrl ?? "")) body.trackingUrl = url;
    if (eta !== toDateInput(o.estimatedDelivery)) body.estimatedDelivery = eta ? new Date(`${eta}T12:00:00`).toISOString() : null;
    if (note.trim()) body.note = note.trim();
    if (Object.keys(body).length === 1) return toast("Nothing to update");
    if ((status === "SHIPPED" || status === "OUT_FOR_DELIVERY") && !(courier && tracking.trim())) {
      return toast.error("Add a courier and tracking number before marking as shipped");
    }
    if (status === "CANCELLED") {
      const ok = await confirm({
        title: "Cancel this order?",
        body: "Stock is returned to inventory and paid online orders are refunded automatically. This can't be undone.",
        confirmLabel: "Cancel order",
      });
      if (!ok) return;
    }
    await run("update", () => adminMutate(`/api/admin/orders/${o.orderNumber}`, "PATCH", body, revalidate(o.orderNumber)), {
      success: status ? `Order marked ${ORDER_STATUS_LABEL[status]?.toLowerCase()}` : "Order updated",
      onSuccess: () => {
        setStatus("");
        setNote("");
      },
    });
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
      <header className="border-b border-white/[0.05] px-5 py-4">
        <h2 className="font-display text-[15px] font-extrabold uppercase tracking-wide">Fulfilment</h2>
      </header>
      <div className="px-5 pt-5">
        {closed ? (
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-coal/60 p-3 text-[13px] text-mist">
            <Lock className="size-4 text-smoke" /> This order is {o.status.toLowerCase()} and can&apos;t be changed.
          </div>
        ) : (
          <ol className="grid grid-cols-6 gap-1">
            {ORDER_FLOW.map((s, i) => (
              <li key={s} className="flex flex-col items-center gap-1.5 text-center" title={ORDER_STATUS_LABEL[s]}>
                <motion.span
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className={cn(
                    "grid size-7 place-items-center rounded-full border text-[10px] font-bold",
                    i < step && "border-success/40 bg-success/15 text-success",
                    i === step && "border-flame bg-flame text-night shadow-[0_0_0_4px_rgba(255,91,31,.15)]",
                    i > step && "border-white/10 text-smoke",
                  )}
                >
                  {i < step ? <Check className="size-3.5" /> : i + 1}
                </motion.span>
                <span className={cn("text-[9.5px] leading-tight", i === step ? "font-semibold text-bone" : "text-smoke")}>{ORDER_STATUS_LABEL[s]}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
      {!closed && (
        <div className="space-y-4 p-5">
          <Field label="Move to">
            <div className="flex flex-wrap gap-1.5">
              {options.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(status === s ? "" : s)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors",
                    status === s
                      ? s === "CANCELLED"
                        ? "border-danger/60 bg-danger/15 text-danger"
                        : "border-flame/60 bg-flame/15 text-flame"
                      : "border-white/10 text-mist hover:border-white/25 hover:text-bone",
                  )}
                >
                  {ORDER_STATUS_LABEL[s]}
                </button>
              ))}
            </div>
          </Field>
          <div className="space-y-3 rounded-2xl border border-white/[0.06] bg-coal/50 p-4">
            <p className="flex items-center gap-2 text-[12.5px] font-semibold text-mist">
              <Truck className="size-4 text-flame" /> Shipping
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Courier" htmlFor="f-courier">
                <select id="f-courier" value={courier} onChange={(e) => setCourier(e.target.value)} className={inputSm}>
                  <option value="">Select…</option>
                  {COURIERS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                  {courier && !(COURIERS as readonly string[]).includes(courier) && <option>{courier}</option>}
                </select>
              </Field>
              <Field label="Est. delivery" htmlFor="f-eta">
                <input id="f-eta" type="date" value={eta} onChange={(e) => setEta(e.target.value)} className={cn(inputSm, "[color-scheme:dark]")} />
              </Field>
            </div>
            <Field label="Tracking number" htmlFor="f-track">
              <input id="f-track" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="RM123456789GB" className={cn(inputSm, "font-mono")} />
            </Field>
            <Field label="Tracking URL" hint={!trackingUrl && autoUrl ? "Auto-filled from the courier on save" : undefined} htmlFor="f-url">
              <input id="f-url" value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} placeholder={autoUrl || "https://…"} className={inputSm} />
            </Field>
          </div>
          <Field label="Note (optional)" hint="Included in the timeline and the customer email" htmlFor="f-note">
            <textarea id="f-note" rows={2} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className={cn(inputSm, "!h-auto py-2.5")} />
          </Field>
          <Checkbox checked={notify} onChange={setNotify} label="Email the customer about this update" />
          <Button className="w-full" onClick={submit} loading={busy === "update"} variant={status === "CANCELLED" ? "danger" : "primary"}>
            {status === "CANCELLED" ? "Cancel order" : status ? `Mark ${ORDER_STATUS_LABEL[status]}` : "Save shipping details"}
          </Button>
        </div>
      )}
      {dialog}
    </section>
  );
}

export function AddNote({ orderNumber }: { orderNumber: string }) {
  const { busy, run } = useMutation();
  const [note, setNote] = useState("");
  const [visibility, setVisibility] = useState<"internal" | "public">("internal");
  const submit = () => {
    if (!note.trim()) return;
    run("note", () => adminMutate(`/api/admin/orders/${orderNumber}/notes`, "POST", { note: note.trim(), public: visibility === "public" }, revalidate(orderNumber)), {
      success: visibility === "public" ? "Update added to the customer's timeline" : "Internal note added",
      onSuccess: () => setNote(""),
    });
  };
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-coal/50 p-3">
      <textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
        }}
        maxLength={1000}
        placeholder="Add a note… (Ctrl+Enter to save)"
        className="w-full resize-none bg-transparent px-2 py-1 text-[13.5px] text-bone outline-none placeholder:text-smoke/70"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          value={visibility}
          onChange={setVisibility}
          options={[
            { value: "internal", label: "Internal" },
            { value: "public", label: "Visible to customer" },
          ]}
        />
        <Button size="sm" onClick={submit} loading={busy === "note"} disabled={!note.trim()}>
          <MessageSquarePlus className="size-3.5" /> Add note
        </Button>
      </div>
    </div>
  );
}

export function RefundButton({ orderNumber, max, paymentMethod }: { orderNumber: string; max: number; paymentMethod: string }) {
  const { busy, run } = useMutation();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState<number | null>(max);
  const [reason, setReason] = useState("");
  const [method, setMethod] = useState<"ORIGINAL" | "MANUAL">(paymentMethod === "ONLINE" ? "ORIGINAL" : "MANUAL");
  const [restock, setRestock] = useState(false);
  const invalid = !amount || amount < 1 || amount > max;
  const submit = () =>
    run(
      "refund",
      () => adminMutate(`/api/admin/orders/${orderNumber}/refund`, "POST", { amount, reason: reason.trim() || null, method, restock }, [...revalidate(orderNumber), "/admin/payments"]),
      { success: `Refunded ${formatPrice(amount ?? 0)}`, onSuccess: () => setOpen(false) },
    );
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => { setAmount(max); setOpen(true); }}>
        <RotateCcw className="size-3.5" /> Refund
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Issue refund"
        description={`Up to ${formatPrice(max)} can be refunded on ${orderNumber}. The customer is emailed automatically.`}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="danger" onClick={submit} loading={busy === "refund"} disabled={invalid}>
              <Send className="size-3.5" /> Refund {amount ? formatPrice(amount) : ""}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Amount" error={amount && amount > max ? `Maximum is ${formatPrice(max)}` : undefined} aside={<button type="button" className="font-semibold text-flame" onClick={() => setAmount(max)}>Full amount</button>}>
            <MoneyInput value={amount} onChange={setAmount} nullable />
          </Field>
          <Field label="Reason" htmlFor="r-reason">
            <input id="r-reason" value={reason} maxLength={255} onChange={(e) => setReason(e.target.value)} placeholder="Damaged in transit" className={inputSm} />
          </Field>
          <Field label="Refund method">
            <Segmented
              value={method}
              onChange={setMethod}
              options={[
                { value: "ORIGINAL", label: "Original payment" },
                { value: "MANUAL", label: "Manual (bank transfer, etc.)" },
              ]}
            />
          </Field>
          <Checkbox checked={restock} onChange={setRestock} label="Put all items back into stock" />
        </div>
      </Modal>
    </>
  );
}
