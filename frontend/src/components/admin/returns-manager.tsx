"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, PackageCheck, RotateCcw, Truck, X } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/misc";
import { RETURN_FLOW } from "@/lib/admin";
import type { ReturnRequest } from "@/lib/types";
import { cn, formatDateTime, formatPrice, titleCase } from "@/lib/utils";
import { Checkbox, Drawer, Field, inputSm, MoneyInput } from "./controls";
import { AdminThumb } from "./thumb";
import { EmptyRow, KeyVal, rowClass, TableWrap, Td, Th } from "./ui";
import { useMutation } from "./use-mutation";

const ACTION: Record<string, { label: string; icon: typeof Check; variant: "primary" | "danger" | "outline" }> = {
  APPROVED: { label: "Approve", icon: Check, variant: "primary" },
  REJECTED: { label: "Reject", icon: X, variant: "danger" },
  PICKED_UP: { label: "Mark picked up", icon: Truck, variant: "outline" },
  RECEIVED: { label: "Mark received", icon: PackageCheck, variant: "primary" },
  REFUNDED: { label: "Refund", icon: RotateCcw, variant: "primary" },
};

const STEPS = ["REQUESTED", "APPROVED", "PICKED_UP", "RECEIVED", "REFUNDED"];

const itemsTotal = (r: ReturnRequest) => r.items.reduce((a, i) => a + (i.price ?? 0) * i.quantity, 0);

export function ReturnsManager({ returns, all, openId }: { returns: ReturnRequest[]; all: ReturnRequest[]; openId?: string }) {
  const [selectedId, setSelectedId] = useState<string | null>(openId ?? null);
  const selected = all.find((r) => r.id === selectedId) ?? null;

  return (
    <>
      <TableWrap>
        <thead>
          <tr>
            <Th>RMA</Th>
            <Th>Order</Th>
            <Th>Customer</Th>
            <Th>Reason</Th>
            <Th>Items</Th>
            <Th>Status</Th>
            <Th align="right">Value</Th>
          </tr>
        </thead>
        <tbody>
          {returns.map((r) => (
            <tr key={r.id} className={cn(rowClass, "cursor-pointer")} onClick={() => setSelectedId(r.id)}>
              <Td>
                <span className="font-mono text-[12.5px] font-semibold group-hover:text-flame">{r.rmaNumber}</span>
                <p className="text-[11px] text-smoke">{formatDateTime(r.createdAt)}</p>
              </Td>
              <Td>
                <Link href={`/admin/orders/${r.orderNumber}`} onClick={(e) => e.stopPropagation()} className="font-mono text-[12.5px] text-mist hover:text-flame">
                  {r.orderNumber}
                </Link>
              </Td>
              <Td>
                <p className="font-semibold">{r.customer?.name ?? "—"}</p>
                <p className="text-[11.5px] text-smoke">{r.customer?.email}</p>
              </Td>
              <Td className="max-w-[220px] truncate text-mist">{r.reason}</Td>
              <Td className="text-mist">{r.items.reduce((a, i) => a + i.quantity, 0)}</Td>
              <Td>
                <StatusBadge status={r.status} />
              </Td>
              <Td align="right" className="font-semibold">{formatPrice(r.refundAmount || itemsTotal(r))}</Td>
            </tr>
          ))}
          {!returns.length && <EmptyRow colSpan={7} title="No returns here" body="Return requests from customers will appear in this list." />}
        </tbody>
      </TableWrap>
      <Drawer
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={selected ? `Return ${selected.rmaNumber}` : "Return"}
        description={selected ? `Requested ${formatDateTime(selected.createdAt)} · updated ${formatDateTime(selected.updatedAt)}` : undefined}
        width="max-w-2xl"
      >
        {selected && <ReturnDetail key={selected.id + selected.status} r={selected} />}
      </Drawer>
    </>
  );
}

function ReturnDetail({ r }: { r: ReturnRequest }) {
  const { busy, run } = useMutation();
  const [note, setNote] = useState(r.adminNote ?? "");
  const [refund, setRefund] = useState<number | null>(r.refundAmount || itemsTotal(r));
  const [restock, setRestock] = useState(true);
  const next = RETURN_FLOW[r.status] ?? [];
  const step = STEPS.indexOf(r.status);

  const act = (status: string) =>
    run(
      status,
      () =>
        adminMutate(
          `/api/admin/returns/${r.id}`,
          "PATCH",
          {
            status,
            adminNote: note.trim() || null,
            refundAmount: refund ?? undefined,
            restock,
          },
          ["/admin/returns", `/admin/orders/${r.orderNumber}`, "/admin"],
        ),
      { success: `Return ${titleCase(status).toLowerCase()}` },
    );

  return (
    <div className="space-y-6">
      {r.status === "REJECTED" ? (
        <div className="rounded-2xl border border-danger/25 bg-danger/[0.07] p-4 text-[13px] text-danger">This return was rejected.</div>
      ) : (
        <ol className="flex items-center">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 items-center last:flex-none">
              <span className="flex flex-col items-center gap-1">
                <span
                  className={cn(
                    "grid size-7 place-items-center rounded-full border text-[10px] font-bold",
                    i < step && "border-success/40 bg-success/15 text-success",
                    i === step && "border-flame bg-flame text-night",
                    i > step && "border-white/10 text-smoke",
                  )}
                >
                  {i < step ? <Check className="size-3.5" /> : i + 1}
                </span>
                <span className={cn("text-[10px]", i === step ? "font-semibold text-bone" : "text-smoke")}>{titleCase(s)}</span>
              </span>
              {i < STEPS.length - 1 && <span className={cn("mx-1 mb-4 h-px flex-1", i < step ? "bg-success/40" : "bg-white/10")} />}
            </li>
          ))}
        </ol>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.06] bg-graphite/60 p-4">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-smoke">Customer</p>
          {r.customer ? (
            <Link href={`/admin/customers/${r.customer.id}`} className="font-semibold hover:text-flame">
              {r.customer.name}
            </Link>
          ) : (
            "—"
          )}
          <p className="text-[12.5px] text-smoke">{r.customer?.email}</p>
          {r.customer?.phone && <p className="text-[12.5px] text-smoke">{r.customer.phone}</p>}
        </div>
        <div className="rounded-2xl border border-white/[0.06] bg-graphite/60 p-4">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-smoke">Order</p>
          <Link href={`/admin/orders/${r.orderNumber}`} className="inline-flex items-center gap-1 font-mono font-semibold hover:text-flame">
            {r.orderNumber} <ArrowRight className="size-3.5" />
          </Link>
          <div className="mt-1">
            <StatusBadge status={r.status} />
          </div>
        </div>
      </div>

      <div>
        <p className="label">Items</p>
        <ul className="divide-y divide-white/[0.05] rounded-2xl border border-white/[0.06] bg-graphite/60">
          {r.items.map((i) => (
            <li key={i.orderItemId} className="flex items-center gap-3 p-3">
              <AdminThumb src={i.image} alt={i.name} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{i.name}</p>
                <p className="text-[12px] text-smoke">{i.variantName}</p>
              </div>
              <p className="text-right text-[13px] tabular-nums">
                <span className="text-smoke">{i.quantity} × </span>
                {formatPrice(i.price ?? 0)}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-white/[0.06] bg-graphite/60 p-4">
        <KeyVal label="Reason">{r.reason}</KeyVal>
        {r.details && <p className="mt-2 whitespace-pre-line rounded-xl bg-coal/60 p-3 text-[13px] text-mist">{r.details}</p>}
        <KeyVal label="Items value" className="mt-2">{formatPrice(itemsTotal(r))}</KeyVal>
        {r.refundAmount > 0 && <KeyVal label="Refund amount">{formatPrice(r.refundAmount)}</KeyVal>}
      </div>

      <Field label="Admin note" hint="Included in the status email to the customer." htmlFor="ret-note">
        <textarea id="ret-note" rows={3} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className={cn(inputSm, "!h-auto py-2.5")} disabled={!next.length} />
      </Field>

      {next.length > 0 ? (
        <div className="space-y-4 rounded-2xl border border-flame/20 bg-flame/[0.04] p-4">
          {next.includes("RECEIVED") && <Checkbox checked={restock} onChange={setRestock} label="Put received items back into stock" />}
          {next.includes("REFUNDED") && (
            <Field label="Refund amount" hint="Refunded to the original payment method (or manually for COD orders).">
              <MoneyInput value={refund} onChange={setRefund} nullable />
            </Field>
          )}
          <div className="flex flex-wrap gap-2">
            {next.map((s) => {
              const a = ACTION[s];
              return (
                <Button key={s} size="sm" variant={a.variant} loading={busy === s} disabled={!!busy || (s === "REFUNDED" && !refund)} onClick={() => act(s)}>
                  <a.icon className="size-3.5" /> {a.label}
                  {s === "REFUNDED" && refund ? ` ${formatPrice(refund)}` : ""}
                </Button>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="rounded-2xl border border-white/[0.06] bg-graphite/60 p-4 text-[13px] text-smoke">This return is closed — no further actions.</p>
      )}
    </div>
  );
}
