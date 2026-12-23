"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Banknote, Clock, Pencil, Plus, Trash2, Truck } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { EmptyState, StatusBadge } from "@/components/ui/misc";
import type { ShippingMethod } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";
import { Drawer, Field, inputSm, MoneyInput, Toggle, useConfirm } from "./controls";
import { PageHeader } from "./ui";
import { useMutation } from "./use-mutation";

const REVALIDATE = ["/admin/shipping", "/checkout"];
type Form = Omit<ShippingMethod, "id">;
const blank = (sort: number): Form => ({ name: "", description: "", rate: 399, freeAbove: null, minDays: 2, maxDays: 4, codAvailable: true, isActive: true, sortOrder: sort });

export function ShippingManager({ methods }: { methods: ShippingMethod[] }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const [editing, setEditing] = useState<ShippingMethod | "new" | null>(null);
  const [f, setF] = useState<Form>(blank(0));
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));

  const open = (m: ShippingMethod | "new") => {
    setEditing(m);
    if (m === "new") setF(blank(methods.length));
    else {
      const { id: _id, ...rest } = m;
      void _id;
      setF(rest);
    }
  };

  const save = () => {
    if (f.name.trim().length < 2) return toast.error("Name the shipping method");
    if (f.maxDays < f.minDays) return toast.error("Max days must be at least min days");
    const body = { ...f, name: f.name.trim(), description: f.description?.trim() || null };
    const isNew = editing === "new";
    run("save", () => (isNew ? adminMutate("/api/admin/shipping-methods", "POST", body, REVALIDATE) : adminMutate(`/api/admin/shipping-methods/${(editing as ShippingMethod).id}`, "PUT", body, REVALIDATE)), {
      success: isNew ? "Shipping method added" : "Shipping method saved",
      onSuccess: () => setEditing(null),
    });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Configuration"
        title="Shipping"
        description="Delivery options offered at checkout, with free-delivery thresholds."
        actions={
          <Button size="sm" onClick={() => open("new")}>
            <Plus className="size-4" /> New method
          </Button>
        }
      />
      {methods.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {methods.map((m, i) => (
            <motion.article
              key={m.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={cn("group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70 p-5 transition-colors hover:border-white/15", !m.isActive && "opacity-60")}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-flame/10 text-flame">
                  <Truck className="size-5" />
                </span>
                <StatusBadge status={m.isActive ? "DELIVERED" : "VOID"} label={m.isActive ? "Active" : "Off"} />
              </div>
              <h3 className="mt-4 font-display text-lg font-extrabold uppercase">{m.name}</h3>
              {m.description && <p className="mt-1 line-clamp-2 text-[13px] text-mist">{m.description}</p>}
              <p className="mt-4 font-display text-3xl font-extrabold tabular-nums">{m.rate ? formatPrice(m.rate) : "Free"}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-smoke">
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" /> {m.minDays}–{m.maxDays} days
                </span>
                {m.freeAbove !== null && <span className="text-volt">Free over {formatPrice(m.freeAbove)}</span>}
                {m.codAvailable && (
                  <span className="inline-flex items-center gap-1">
                    <Banknote className="size-3.5" /> COD
                  </span>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/[0.05] pt-3">
                <span className="font-mono text-[11px] text-smoke">Sort {m.sortOrder}</span>
                <div className="flex gap-1">
                  <button onClick={() => open(m)} className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label={`Edit ${m.name}`}>
                    <Pencil className="size-4" />
                  </button>
                  <button
                    onClick={async () => {
                      if (await confirm({ title: `Delete ${m.name}?`, body: "It will no longer be offered at checkout. Past orders keep their shipping details." }))
                        run(m.id, () => adminMutate(`/api/admin/shipping-methods/${m.id}`, "DELETE", undefined, REVALIDATE), { success: "Shipping method deleted" });
                    }}
                    className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-danger/10 hover:text-danger"
                    aria-label={`Delete ${m.name}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Truck className="size-6" />} title="No shipping methods" body="Customers can't check out until you add one." action={<Button size="sm" onClick={() => open("new")}>Add method</Button>} />
      )}

      <Drawer
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "New shipping method" : "Edit shipping method"}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={save} loading={busy === "save"}>
              Save method
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <Field label="Name" htmlFor="sh-name">
            <input id="sh-name" value={f.name} onChange={(e) => set("name", e.target.value)} className={inputSm} placeholder="Standard UK Delivery" autoFocus />
          </Field>
          <Field label="Description" htmlFor="sh-desc">
            <input id="sh-desc" value={f.description ?? ""} onChange={(e) => set("description", e.target.value)} className={inputSm} placeholder="Royal Mail Tracked 48" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Rate" hint="£0 for always free">
              <MoneyInput value={f.rate} onChange={(v) => set("rate", v ?? 0)} />
            </Field>
            <Field label="Free above" hint="Leave empty for no threshold">
              <MoneyInput nullable value={f.freeAbove} onChange={(v) => set("freeAbove", v)} placeholder="—" />
            </Field>
            <Field label="Min days" htmlFor="sh-min">
              <input id="sh-min" type="number" min={0} value={f.minDays} onChange={(e) => set("minDays", Math.max(0, Number(e.target.value) || 0))} className={inputSm} />
            </Field>
            <Field label="Max days" htmlFor="sh-max">
              <input id="sh-max" type="number" min={0} value={f.maxDays} onChange={(e) => set("maxDays", Math.max(0, Number(e.target.value) || 0))} className={inputSm} />
            </Field>
            <Field label="Sort order" htmlFor="sh-sort">
              <input id="sh-sort" type="number" value={f.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value) || 0)} className={inputSm} />
            </Field>
          </div>
          <div className="space-y-4 rounded-2xl border border-white/[0.06] bg-graphite/50 p-4">
            <Toggle checked={f.isActive} onChange={(v) => set("isActive", v)} label="Active" description="Offered at checkout" />
            <Toggle checked={f.codAvailable} onChange={(v) => set("codAvailable", v)} label="Cash on delivery available" description="Only applies when COD is enabled in store settings" />
          </div>
        </div>
      </Drawer>
      {dialog}
    </div>
  );
}
