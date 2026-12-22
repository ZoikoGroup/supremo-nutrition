"use client";

import Link from "next/link";
import { useState } from "react";
import { History, Loader2, SlidersHorizontal } from "lucide-react";
import { adminFetch, adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/misc";
import type { InventoryRow, StockMovement } from "@/lib/types";
import { cn, formatDateTime, formatPrice, titleCase } from "@/lib/utils";
import { Drawer, Field, inputSm, Modal, Segmented } from "./controls";
import { AdminThumb } from "./thumb";
import { EmptyRow, rowClass, TableWrap, Td, Th } from "./ui";
import { useMutation } from "./use-mutation";

const REASONS = ["RESTOCK", "ADJUSTMENT", "DAMAGED", "RETURN"] as const;

export function InventoryTable({ rows }: { rows: InventoryRow[] }) {
  const { busy, run } = useMutation();
  const [adjust, setAdjust] = useState<InventoryRow | null>(null);
  const [mode, setMode] = useState<"ADD" | "SET">("ADD");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState<(typeof REASONS)[number]>("RESTOCK");
  const [note, setNote] = useState("");

  const [ledgerFor, setLedgerFor] = useState<InventoryRow | "all" | null>(null);
  const [ledger, setLedger] = useState<StockMovement[] | null>(null);

  const openAdjust = (r: InventoryRow) => {
    setAdjust(r);
    setMode("ADD");
    setQty("");
    setReason("RESTOCK");
    setNote("");
  };

  const openLedger = async (r: InventoryRow | "all") => {
    setLedgerFor(r);
    setLedger(null);
    const res = await adminFetch<StockMovement[]>("/api/admin/inventory/movements", r === "all" ? { limit: "200" } : { variantId: r.variantId, limit: "200" });
    setLedger(res.ok ? res.data : []);
  };

  const n = Number(qty);
  const preview = adjust && qty !== "" && Number.isFinite(n) ? (mode === "SET" ? n : adjust.stock + n) : null;

  const submit = () => {
    if (!adjust) return;
    if (qty === "" || !Number.isInteger(n)) return;
    run(
      "adjust",
      () => adminMutate(`/api/admin/inventory/${adjust.variantId}/adjust`, "POST", { mode, quantity: n, reason, note: note.trim() || null }, ["/admin/inventory", "/admin/products", "/shop"]),
      { success: `Stock for ${adjust.sku} updated`, onSuccess: () => setAdjust(null) },
    );
  };

  return (
    <>
      <div className="flex justify-end border-b border-white/[0.05] px-4 py-2">
        <button onClick={() => openLedger("all")} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-semibold text-mist hover:bg-white/5 hover:text-bone">
          <History className="size-3.5" /> Recent stock movements
        </button>
      </div>
      <TableWrap maxHeight="70vh">
        <thead>
          <tr>
            <Th>Product</Th>
            <Th>SKU</Th>
            <Th align="right">Price</Th>
            <Th>Stock level</Th>
            <Th>Status</Th>
            <Th align="right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const pct = Math.min(100, (r.stock / Math.max(1, r.lowStockThreshold * 4)) * 100);
            return (
              <tr key={r.variantId} className={cn(rowClass, !r.isActive && "opacity-60")}>
                <Td>
                  <Link href={`/admin/products/${r.productId}`} className="flex items-center gap-3">
                    <AdminThumb src={r.image} alt={r.productName} size={40} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold group-hover:text-flame">{r.productName}</span>
                      <span className="block text-[12px] text-smoke">
                        {r.label}
                        {!r.isActive && " · inactive"}
                      </span>
                    </span>
                  </Link>
                </Td>
                <Td className="font-mono text-[12px] text-mist">{r.sku}</Td>
                <Td align="right">{formatPrice(r.price)}</Td>
                <Td>
                  <div className="flex items-center gap-3">
                    <span className={cn("w-10 text-right font-display text-lg font-extrabold tabular-nums", r.status === "OUT" ? "text-danger" : r.status === "LOW" ? "text-warning" : "text-bone")}>{r.stock}</span>
                    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/[0.06]" title={`Low-stock threshold: ${r.lowStockThreshold}`}>
                      <div className={cn("h-full rounded-full", r.status === "OUT" ? "bg-danger" : r.status === "LOW" ? "bg-warning" : "bg-success")} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="hidden text-[11px] text-smoke xl:inline">low ≤ {r.lowStockThreshold}</span>
                  </div>
                </Td>
                <Td>
                  <StatusBadge status={r.status} label={r.status === "IN_STOCK" ? "In stock" : r.status === "LOW" ? "Low" : "Out"} />
                </Td>
                <Td align="right">
                  <div className="flex justify-end gap-1.5">
                    <Button size="sm" variant="outline" className="!h-8 !px-3" onClick={() => openAdjust(r)}>
                      <SlidersHorizontal className="size-3.5" /> Adjust
                    </Button>
                    <button onClick={() => openLedger(r)} className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label={`Stock history for ${r.sku}`} title="Stock history">
                      <History className="size-4" />
                    </button>
                  </div>
                </Td>
              </tr>
            );
          })}
          {!rows.length && <EmptyRow colSpan={6} title="No variants match" />}
        </tbody>
      </TableWrap>

      <Modal
        open={!!adjust}
        onClose={() => setAdjust(null)}
        title="Adjust stock"
        description={adjust ? `${adjust.productName} · ${adjust.label} · ${adjust.sku}` : undefined}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setAdjust(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={submit} loading={busy === "adjust"} disabled={preview === null || preview < 0 || !Number.isInteger(n)}>
              Save adjustment
            </Button>
          </>
        }
      >
        {adjust && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-coal p-4">
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-smoke">Current</p>
                <p className="font-display text-3xl font-extrabold tabular-nums">{adjust.stock}</p>
              </div>
              <span className="text-2xl text-smoke">→</span>
              <div className="text-right">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-smoke">New</p>
                <p className={cn("font-display text-3xl font-extrabold tabular-nums", preview !== null && preview < 0 ? "text-danger" : "text-flame")}>{preview ?? "—"}</p>
              </div>
            </div>
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: "ADD", label: "Add / remove" },
                { value: "SET", label: "Set exact count" },
              ]}
            />
            <Field label={mode === "ADD" ? "Quantity (use a negative number to remove)" : "New stock count"} htmlFor="adj-qty" error={preview !== null && preview < 0 ? "Stock can't go below zero" : undefined}>
              <input id="adj-qty" type="number" step={1} autoFocus value={qty} onChange={(e) => setQty(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} className={cn(inputSm, "tabular-nums")} placeholder={mode === "ADD" ? "e.g. 24 or -3" : "e.g. 120"} />
            </Field>
            <Field label="Reason">
              <div className="flex flex-wrap gap-1.5">
                {REASONS.map((r) => (
                  <button key={r} type="button" onClick={() => setReason(r)} className={cn("rounded-full border px-3 py-1.5 text-[12px] font-semibold", reason === r ? "border-flame/50 bg-flame/15 text-flame" : "border-white/10 text-mist hover:border-white/25")}>
                    {titleCase(r)}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Note (optional)" htmlFor="adj-note">
              <input id="adj-note" value={note} maxLength={255} onChange={(e) => setNote(e.target.value)} placeholder="PO #1042 from supplier" className={inputSm} />
            </Field>
          </div>
        )}
      </Modal>

      <Drawer
        open={ledgerFor !== null}
        onClose={() => setLedgerFor(null)}
        title="Stock ledger"
        description={ledgerFor === "all" ? "Latest movements across all variants" : ledgerFor ? `${ledgerFor.productName} · ${ledgerFor.label} · ${ledgerFor.sku}` : undefined}
      >
        {ledger === null ? (
          <div className="grid place-items-center py-20 text-smoke">
            <Loader2 className="size-6 animate-spin" />
          </div>
        ) : ledger.length ? (
          <ol className="relative space-y-3 border-l border-white/10 pl-5">
            {ledger.map((m) => (
              <li key={m.id} className="relative">
                <span className={cn("absolute -left-[26px] top-3 size-3 rounded-full border-2 border-coal", m.delta >= 0 ? "bg-success" : "bg-danger")} />
                <div className="rounded-2xl border border-white/[0.06] bg-graphite/60 p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className={cn("font-display text-lg font-extrabold tabular-nums", m.delta >= 0 ? "text-success" : "text-danger")}>
                      {m.delta > 0 ? "+" : ""}
                      {m.delta}
                    </span>
                    <StatusBadge status={m.reason === "SALE" ? "SHIPPED" : m.reason === "RESTOCK" ? "IN_STOCK" : m.reason === "DAMAGED" ? "OUT" : "CONFIRMED"} label={titleCase(m.reason)} />
                  </div>
                  {ledgerFor === "all" && (
                    <p className="mt-1 text-[12.5px] font-semibold">
                      {m.productName} <span className="font-mono text-[11px] font-normal text-smoke">{m.sku}</span>
                    </p>
                  )}
                  <p className="mt-1 text-[12px] text-smoke">
                    Balance after: <span className="tabular-nums text-mist">{m.stockAfter}</span>
                    {m.reference && (
                      <>
                        {" · "}
                        {/^SN-/.test(m.reference) ? (
                          <Link href={`/admin/orders/${m.reference}`} className="font-mono text-flame hover:underline">
                            {m.reference}
                          </Link>
                        ) : (
                          <span className="font-mono">{m.reference}</span>
                        )}
                      </>
                    )}
                  </p>
                  {m.note && <p className="mt-1 text-[12.5px] text-mist">{m.note}</p>}
                  <p className="mt-1.5 font-mono text-[10.5px] text-smoke">{formatDateTime(m.createdAt)}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="py-16 text-center text-sm text-smoke">No stock movements recorded yet.</p>
        )}
      </Drawer>
    </>
  );
}
