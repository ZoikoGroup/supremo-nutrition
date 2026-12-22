"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BadgePercent, Copy, Dices, Globe, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/misc";
import { fromLocalInput, randomCode, toLocalInput } from "@/lib/admin";
import type { Coupon } from "@/lib/types";
import { cn, formatDate, formatPrice } from "@/lib/utils";
import { Drawer, Field, inputSm, MoneyInput, Segmented, Toggle, useConfirm } from "./controls";
import { EmptyRow, PageHeader, rowClass, StatTile, TableWrap, Td, Th } from "./ui";
import { useMutation } from "./use-mutation";

const REVALIDATE = ["/admin/coupons", "/offers"];

type Form = {
  code: string;
  description: string;
  type: "PERCENT" | "FIXED" | "FREE_SHIPPING";
  value: number; // percent, or pence for FIXED
  maxDiscount: number | null;
  minOrder: number | null;
  usageLimit: string;
  perUserLimit: string;
  firstOrderOnly: boolean;
  isPublic: boolean;
  active: boolean;
  startsAt: string;
  expiresAt: string;
};

const blank = (): Form => ({
  code: "",
  description: "",
  type: "PERCENT",
  value: 10,
  maxDiscount: null,
  minOrder: null,
  usageLimit: "",
  perUserLimit: "1",
  firstOrderOnly: false,
  isPublic: true,
  active: true,
  startsAt: "",
  expiresAt: "",
});

function state(c: Coupon, now: number) {
  if (!c.active) return { key: "VOID", label: "Inactive" };
  if (c.expiresAt && new Date(c.expiresAt).getTime() < now) return { key: "CANCELLED", label: "Expired" };
  if (c.startsAt && new Date(c.startsAt).getTime() > now) return { key: "PENDING", label: "Scheduled" };
  if (c.usageLimit && c.usedCount >= c.usageLimit) return { key: "RETURNED", label: "Used up" };
  return { key: "DELIVERED", label: "Live" };
}

export function describe(c: Pick<Coupon, "type" | "value" | "maxDiscount" | "minOrder">) {
  const main = c.type === "PERCENT" ? `${c.value}% off` : c.type === "FIXED" ? `${formatPrice(c.value)} off` : "Free shipping";
  const extras = [c.maxDiscount ? `max ${formatPrice(c.maxDiscount)}` : null, c.minOrder ? `over ${formatPrice(c.minOrder)}` : null].filter(Boolean);
  return extras.length ? `${main} · ${extras.join(" · ")}` : main;
}

export function CouponsManager({ coupons }: { coupons: Coupon[] }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);
  const [f, setF] = useState<Form>(blank);
  const [now] = useState(() => Date.now());
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));

  const open = (c: Coupon | "new") => {
    setEditing(c);
    setF(
      c === "new"
        ? blank()
        : {
            code: c.code,
            description: c.description ?? "",
            type: c.type,
            value: c.value,
            maxDiscount: c.maxDiscount,
            minOrder: c.minOrder || null,
            usageLimit: c.usageLimit ? String(c.usageLimit) : "",
            perUserLimit: c.perUserLimit ? String(c.perUserLimit) : "",
            firstOrderOnly: c.firstOrderOnly,
            isPublic: c.isPublic,
            active: c.active,
            startsAt: toLocalInput(c.startsAt),
            expiresAt: toLocalInput(c.expiresAt),
          },
    );
  };

  const save = () => {
    if (f.code.trim().length < 3) return toast.error("Code must be at least 3 characters");
    if (f.type === "PERCENT" && (f.value < 1 || f.value > 100)) return toast.error("Percent must be between 1 and 100");
    if (f.type === "FIXED" && f.value <= 0) return toast.error("Enter the discount amount");
    const body = {
      code: f.code.trim().toUpperCase(),
      description: f.description.trim() || null,
      type: f.type,
      value: f.type === "FREE_SHIPPING" ? 0 : f.value,
      maxDiscount: f.type === "PERCENT" ? f.maxDiscount : null,
      minOrder: f.minOrder ?? 0,
      usageLimit: f.usageLimit ? Math.max(1, Number(f.usageLimit)) : null,
      perUserLimit: f.perUserLimit ? Math.max(1, Number(f.perUserLimit)) : null,
      firstOrderOnly: f.firstOrderOnly,
      isPublic: f.isPublic,
      active: f.active,
      startsAt: fromLocalInput(f.startsAt),
      expiresAt: fromLocalInput(f.expiresAt),
    };
    const isNew = editing === "new";
    run("save", () => (isNew ? adminMutate("/api/admin/coupons", "POST", body, REVALIDATE) : adminMutate(`/api/admin/coupons/${(editing as Coupon).id}`, "PUT", body, REVALIDATE)), {
      success: isNew ? `Coupon ${body.code} created` : "Coupon saved",
      onSuccess: () => setEditing(null),
    });
  };

  const live = coupons.filter((c) => state(c, now).key === "DELIVERED").length;
  const uses = coupons.reduce((a, c) => a + c.usedCount, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Marketing"
        title="Coupons"
        description="Discount codes for checkout. Public codes are listed on the Offers page."
        actions={
          <Button size="sm" onClick={() => open("new")}>
            <Plus className="size-4" /> New coupon
          </Button>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile label="Coupons" value={coupons.length} icon={<BadgePercent className="size-4" />} />
        <StatTile label="Live now" value={live} tone="success" />
        <StatTile label="Public offers" value={coupons.filter((c) => c.isPublic && c.active).length} tone="cyan" />
        <StatTile label="Total redemptions" value={uses} tone="flame" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <TableWrap>
          <thead>
            <tr>
              <Th>Code</Th>
              <Th>Discount</Th>
              <Th>Usage</Th>
              <Th>Valid</Th>
              <Th>Status</Th>
              <Th align="right">
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => {
              const st = state(c, now);
              const pct = c.usageLimit ? Math.min(100, (c.usedCount / c.usageLimit) * 100) : 0;
              return (
                <tr key={c.id} className={rowClass}>
                  <Td>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(c.code);
                          toast.success(`Copied ${c.code}`);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-flame/40 bg-flame/[0.07] px-2.5 py-1 font-mono text-[12.5px] font-semibold text-flame hover:bg-flame/15"
                        title="Copy code"
                      >
                        {c.code} <Copy className="size-3 opacity-60" />
                      </button>
                      {c.isPublic ? <Globe className="size-3.5 text-cyan" aria-label="Public" /> : <Lock className="size-3.5 text-smoke" aria-label="Private" />}
                    </div>
                    {c.description && <p className="mt-1 max-w-[260px] truncate text-[11.5px] text-smoke">{c.description}</p>}
                  </Td>
                  <Td>
                    <p className="font-semibold">{describe(c)}</p>
                    <p className="text-[11.5px] text-smoke">
                      {[c.firstOrderOnly && "First order only", c.perUserLimit && `${c.perUserLimit}× per customer`].filter(Boolean).join(" · ") || "Any customer"}
                    </p>
                  </Td>
                  <Td>
                    <p className="tabular-nums">
                      <span className="font-semibold">{c.usedCount}</span>
                      <span className="text-smoke"> / {c.usageLimit ?? "∞"}</span>
                    </p>
                    {c.usageLimit ? (
                      <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-white/[0.06]">
                        <div className={cn("h-full rounded-full", pct >= 90 ? "bg-danger" : pct >= 60 ? "bg-warning" : "bg-flame")} style={{ width: `${pct}%` }} />
                      </div>
                    ) : null}
                  </Td>
                  <Td className="whitespace-nowrap text-[12.5px] text-mist">
                    {c.startsAt ? formatDate(c.startsAt) : "Now"} → {c.expiresAt ? formatDate(c.expiresAt) : "No expiry"}
                  </Td>
                  <Td>
                    <StatusBadge status={st.key} label={st.label} />
                  </Td>
                  <Td align="right">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => open(c)} className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label={`Edit ${c.code}`}>
                        <Pencil className="size-4" />
                      </button>
                      <button
                        disabled={busy === c.id}
                        onClick={async () => {
                          if (await confirm({ title: `Delete ${c.code}?`, body: "Customers will no longer be able to use this code." }))
                            run(c.id, () => adminMutate(`/api/admin/coupons/${c.id}`, "DELETE", undefined, REVALIDATE), { success: "Coupon deleted" });
                        }}
                        className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-danger/10 hover:text-danger"
                        aria-label={`Delete ${c.code}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </Td>
                </tr>
              );
            })}
            {!coupons.length && <EmptyRow colSpan={6} title="No coupons yet" body="Create a code to run a promotion." />}
          </tbody>
        </TableWrap>
      </div>

      <Drawer
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "New coupon" : `Edit ${f.code}`}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={save} loading={busy === "save"}>
              Save coupon
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="relative overflow-hidden rounded-2xl border border-dashed border-flame/40 bg-flame/[0.06] p-5 text-center">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-smoke">Preview</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-flame">{f.code || "CODE"}</p>
            <p className="mt-1 text-[13px] text-mist">
              {describe({ type: f.type, value: f.value, maxDiscount: f.type === "PERCENT" ? f.maxDiscount : null, minOrder: f.minOrder ?? 0 })}
            </p>
          </div>
          <Field label="Code" htmlFor="cp-code">
            <div className="flex gap-2">
              <input id="cp-code" value={f.code} onChange={(e) => set("code", e.target.value.toUpperCase().replace(/\s/g, ""))} maxLength={40} className={cn(inputSm, "font-mono uppercase")} placeholder="SUMMER20" />
              <Button type="button" variant="outline" size="sm" className="!h-10 shrink-0 !rounded-xl" onClick={() => set("code", randomCode("SUPREMO", 6))}>
                <Dices className="size-3.5" /> Generate
              </Button>
            </div>
          </Field>
          <Field label="Description" hint="Shown to shoppers on the Offers page and at checkout." htmlFor="cp-desc">
            <input id="cp-desc" value={f.description} onChange={(e) => set("description", e.target.value)} className={inputSm} placeholder="10% off your first order" />
          </Field>
          <Field label="Discount type">
            <Segmented
              value={f.type}
              onChange={(v) => setF((s) => ({ ...s, type: v, value: v === "PERCENT" ? 10 : v === "FIXED" ? 500 : 0 }))}
              options={[
                { value: "PERCENT", label: "Percentage" },
                { value: "FIXED", label: "Fixed amount" },
                { value: "FREE_SHIPPING", label: "Free shipping" },
              ]}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            {f.type === "PERCENT" && (
              <>
                <Field label="Percent off" htmlFor="cp-val">
                  <div className="relative">
                    <input id="cp-val" type="number" min={1} max={100} value={f.value} onChange={(e) => set("value", Number(e.target.value) || 0)} className={cn(inputSm, "pr-8 tabular-nums")} />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-smoke">%</span>
                  </div>
                </Field>
                <Field label="Max discount" hint="Optional cap">
                  <MoneyInput nullable value={f.maxDiscount} onChange={(v) => set("maxDiscount", v)} placeholder="No cap" />
                </Field>
              </>
            )}
            {f.type === "FIXED" && (
              <Field label="Amount off">
                <MoneyInput value={f.value} onChange={(v) => set("value", v ?? 0)} />
              </Field>
            )}
            <Field label="Minimum order" hint="Subtotal needed to use the code">
              <MoneyInput nullable value={f.minOrder} onChange={(v) => set("minOrder", v)} placeholder="None" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Total usage limit" hint="Leave empty for unlimited" htmlFor="cp-ul">
              <input id="cp-ul" type="number" min={1} value={f.usageLimit} onChange={(e) => set("usageLimit", e.target.value)} className={cn(inputSm, "tabular-nums")} placeholder="Unlimited" />
            </Field>
            <Field label="Uses per customer" htmlFor="cp-pu">
              <input id="cp-pu" type="number" min={1} value={f.perUserLimit} onChange={(e) => set("perUserLimit", e.target.value)} className={cn(inputSm, "tabular-nums")} placeholder="Unlimited" />
            </Field>
            <Field label="Starts" htmlFor="cp-start">
              <input id="cp-start" type="datetime-local" value={f.startsAt} onChange={(e) => set("startsAt", e.target.value)} className={cn(inputSm, "[color-scheme:dark]")} />
            </Field>
            <Field label="Expires" htmlFor="cp-end">
              <input id="cp-end" type="datetime-local" value={f.expiresAt} onChange={(e) => set("expiresAt", e.target.value)} className={cn(inputSm, "[color-scheme:dark]")} />
            </Field>
          </div>
          <div className="space-y-4 rounded-2xl border border-white/[0.06] bg-graphite/50 p-4">
            <Toggle checked={f.active} onChange={(v) => set("active", v)} label="Active" description="Can be redeemed at checkout" />
            <Toggle checked={f.isPublic} onChange={(v) => set("isPublic", v)} label="Show on Offers page" description="Private codes still work when typed in" />
            <Toggle checked={f.firstOrderOnly} onChange={(v) => set("firstOrderOnly", v)} label="First order only" description="Only for customers who haven't ordered before" />
          </div>
        </div>
      </Drawer>
      {dialog}
    </div>
  );
}
