"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, CalendarClock, Eye, EyeOff, Image as ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { EmptyState, StatusBadge } from "@/components/ui/misc";
import { fromLocalInput, toLocalInput } from "@/lib/admin";
import type { Banner } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { ColorPicker, Drawer, Field, ImageUploader, inputSm, Segmented, Toggle, useConfirm } from "./controls";
import { AdminThumb } from "./thumb";
import { PageHeader } from "./ui";
import { useMutation } from "./use-mutation";

const REVALIDATE = ["/admin/banners", "/"];
const PLACEMENTS = [
  { value: "HERO", label: "Hero slider", hint: "Large slides at the top of the homepage" },
  { value: "PROMO", label: "Promo tiles", hint: "Mid-page promotional cards" },
  { value: "STRIP", label: "Strip", hint: "Thin full-width announcement strips" },
] as const;

type Form = Omit<Banner, "id" | "createdAt" | "startsAt" | "endsAt"> & { startsAt: string; endsAt: string };

const blank = (placement: Banner["placement"] = "HERO", sort = 0): Form => ({
  placement,
  eyebrow: "",
  title: "",
  subtitle: "",
  image: null,
  photo: null,
  ctaLabel: "Shop now",
  ctaHref: "/shop",
  accent: "#ff5b1f",
  sortOrder: sort,
  isActive: true,
  startsAt: "",
  endsAt: "",
});

function schedule(b: Pick<Banner, "isActive" | "startsAt" | "endsAt">, now: number) {
  if (!b.isActive) return { key: "VOID", label: "Hidden" };
  if (b.startsAt && new Date(b.startsAt).getTime() > now) return { key: "PENDING", label: "Scheduled" };
  if (b.endsAt && new Date(b.endsAt).getTime() < now) return { key: "CANCELLED", label: "Ended" };
  return { key: "DELIVERED", label: "Live" };
}

export function BannerPreview({ b, compact }: { b: Pick<Banner, "placement" | "eyebrow" | "title" | "subtitle" | "image" | "ctaLabel" | "accent">; compact?: boolean }) {
  const accent = b.accent || "#ff5b1f";
  if (b.placement === "STRIP") {
    return (
      <div className="flex items-center justify-between gap-3 overflow-hidden rounded-xl px-4 py-3" style={{ background: `linear-gradient(90deg, ${accent}33, ${accent}10)`, borderLeft: `3px solid ${accent}` }}>
        <div className="min-w-0">
          {b.eyebrow && <p className="font-mono text-[9.5px] uppercase tracking-[0.2em]" style={{ color: accent }}>{b.eyebrow}</p>}
          <p className="truncate font-display text-sm font-extrabold uppercase">{b.title || "Banner title"}</p>
        </div>
        {b.ctaLabel && <span className="shrink-0 rounded-full bg-bone px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-night">{b.ctaLabel}</span>}
      </div>
    );
  }
  return (
    <div
      className={cn("stage relative grid overflow-hidden rounded-2xl", b.placement === "HERO" ? "grid-cols-[1.3fr_1fr]" : "grid-cols-[1.4fr_1fr]", compact ? "h-40" : "h-56")}
      style={{ ["--stage" as string]: accent }}
    >
      <div className="relative z-10 flex flex-col justify-center gap-1.5 p-5">
        {b.eyebrow && (
          <p className="font-mono text-[9.5px] uppercase tracking-[0.22em]" style={{ color: accent }}>
            {b.eyebrow}
          </p>
        )}
        <p className={cn("h-display", b.placement === "HERO" ? (compact ? "text-xl" : "text-3xl") : "text-lg")}>{b.title || "Banner title"}</p>
        {b.subtitle && !compact && <p className="line-clamp-2 text-[12px] text-mist">{b.subtitle}</p>}
        {b.ctaLabel && (
          <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-night" style={{ background: accent }}>
            {b.ctaLabel} <ArrowRight className="size-3" />
          </span>
        )}
      </div>
      <div className="relative">
        {b.image ? (
          <AdminThumb src={b.image} alt="" size={0} className="absolute inset-0 size-full rounded-none border-0 bg-transparent" />
        ) : (
          <div className="grid h-full place-items-center text-smoke/40">
            <ImageIcon className="size-8" />
          </div>
        )}
      </div>
    </div>
  );
}

export function BannersManager({ banners }: { banners: Banner[] }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const [editing, setEditing] = useState<Banner | "new" | null>(null);
  const [f, setF] = useState<Form>(blank());
  const [now] = useState(() => Date.now());
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));

  const open = (b: Banner | "new", placement?: Banner["placement"]) => {
    setEditing(b);
    if (b === "new") setF(blank(placement, banners.filter((x) => x.placement === (placement ?? "HERO")).length));
    else {
      const { id: _id, createdAt: _c, startsAt, endsAt, ...rest } = b;
      void _id;
      void _c;
      setF({ ...rest, startsAt: toLocalInput(startsAt), endsAt: toLocalInput(endsAt) });
    }
  };

  const toBody = (x: Form) => ({
    ...x,
    eyebrow: x.eyebrow?.trim() || null,
    subtitle: x.subtitle?.trim() || null,
    ctaLabel: x.ctaLabel?.trim() || null,
    ctaHref: x.ctaHref?.trim() || null,
    startsAt: fromLocalInput(x.startsAt),
    endsAt: fromLocalInput(x.endsAt),
  });

  const save = () => {
    if (f.title.trim().length < 2) return toast.error("Add a title");
    const isNew = editing === "new";
    run("save", () => (isNew ? adminMutate("/api/admin/banners", "POST", toBody(f), REVALIDATE) : adminMutate(`/api/admin/banners/${(editing as Banner).id}`, "PUT", toBody(f), REVALIDATE)), {
      success: isNew ? "Banner created" : "Banner saved",
      onSuccess: () => setEditing(null),
    });
  };

  const toggle = (b: Banner) => {
    const { id, createdAt: _c, ...rest } = b;
    void _c;
    run(id, () => adminMutate(`/api/admin/banners/${id}`, "PUT", { ...rest, isActive: !b.isActive }, REVALIDATE), { success: b.isActive ? "Banner hidden" : "Banner is live" });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Content"
        title="Banners"
        description="Homepage hero slides, promo tiles and strips. Schedule them for campaigns."
        actions={
          <Button size="sm" onClick={() => open("new")}>
            <Plus className="size-4" /> New banner
          </Button>
        }
      />
      <div className="space-y-8">
        {PLACEMENTS.map((p) => {
          const list = banners.filter((b) => b.placement === p.value);
          return (
            <section key={p.value}>
              <div className="mb-3 flex items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold uppercase">
                    {p.label} <span className="text-smoke">· {list.length}</span>
                  </h2>
                  <p className="text-[12.5px] text-smoke">{p.hint}</p>
                </div>
                <button onClick={() => open("new", p.value)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] font-semibold text-flame hover:bg-flame/10">
                  <Plus className="size-3.5" /> Add
                </button>
              </div>
              {list.length ? (
                <div className={cn("grid gap-4", p.value === "STRIP" ? "lg:grid-cols-2" : "md:grid-cols-2 2xl:grid-cols-3")}>
                  {list.map((b, i) => {
                    const st = schedule(b, now);
                    return (
                      <motion.article
                        key={b.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className={cn("group rounded-2xl border border-white/[0.06] bg-graphite/70 p-3 transition-colors hover:border-white/15", !b.isActive && "opacity-70")}
                      >
                        <BannerPreview b={b} compact />
                        <div className="mt-3 flex items-center justify-between gap-2 px-1">
                          <div className="flex min-w-0 items-center gap-2">
                            <StatusBadge status={st.key} label={st.label} />
                            {(b.startsAt || b.endsAt) && (
                              <span className="inline-flex items-center gap-1 truncate text-[11.5px] text-smoke">
                                <CalendarClock className="size-3" />
                                {b.startsAt ? formatDate(b.startsAt, { day: "numeric", month: "short" }) : "now"} – {b.endsAt ? formatDate(b.endsAt, { day: "numeric", month: "short" }) : "∞"}
                              </span>
                            )}
                            <span className="font-mono text-[10.5px] text-smoke">#{b.sortOrder}</span>
                          </div>
                          <div className="flex shrink-0 gap-0.5">
                            <button onClick={() => toggle(b)} disabled={busy === b.id} className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label={b.isActive ? "Hide" : "Show"} title={b.isActive ? "Hide" : "Show"}>
                              {b.isActive ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                            </button>
                            <button onClick={() => open(b)} className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label="Edit banner">
                              <Pencil className="size-4" />
                            </button>
                            <button
                              onClick={async () => {
                                if (await confirm({ title: "Delete banner?", body: `“${b.title}” will be removed from the homepage.` }))
                                  run(b.id, () => adminMutate(`/api/admin/banners/${b.id}`, "DELETE", undefined, REVALIDATE), { success: "Banner deleted" });
                              }}
                              className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-danger/10 hover:text-danger"
                              aria-label="Delete banner"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              ) : (
                <EmptyState icon={<ImageIcon className="size-6" />} title={`No ${p.label.toLowerCase()}`} className="py-10" />
              )}
            </section>
          );
        })}
      </div>

      <Drawer
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "New banner" : "Edit banner"}
        width="max-w-2xl"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={save} loading={busy === "save"}>
              Save banner
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="sticky -top-6 z-10 -mx-6 -mt-6 border-b border-white/[0.06] bg-coal/95 px-6 py-4 backdrop-blur">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-smoke">Live preview</p>
            <BannerPreview b={f} />
          </div>
          <Field label="Placement">
            <Segmented value={f.placement} onChange={(v) => set("placement", v)} options={PLACEMENTS.map((p) => ({ value: p.value, label: p.label }))} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Eyebrow" htmlFor="b-eyebrow">
              <input id="b-eyebrow" value={f.eyebrow ?? ""} maxLength={80} onChange={(e) => set("eyebrow", e.target.value)} className={inputSm} placeholder="New formula" />
            </Field>
            <Field label="Title" htmlFor="b-title">
              <input id="b-title" value={f.title} maxLength={160} onChange={(e) => set("title", e.target.value)} className={inputSm} placeholder="Built for the last rep." />
            </Field>
          </div>
          <Field label="Subtitle" aside={`${(f.subtitle ?? "").length}/300`} htmlFor="b-sub">
            <textarea id="b-sub" rows={2} value={f.subtitle ?? ""} maxLength={300} onChange={(e) => set("subtitle", e.target.value)} className={cn(inputSm, "!h-auto py-2.5")} />
          </Field>
          <Field label={f.placement === "HERO" ? "Product image" : "Image"} hint={f.placement === "HERO" ? "A cut-out product shot (transparent PNG/WebP) that floats over the photo." : undefined}>
            <ImageUploader value={f.image} onChange={(v) => set("image", v)} aspect="aspect-[16/7]" />
          </Field>
          {f.placement === "HERO" && (
            <Field label="Lifestyle photo" hint="Athlete or gym photograph shown behind the slide. Portrait, at least 900 × 1100.">
              <ImageUploader value={f.photo} onChange={(v) => set("photo", v)} aspect="aspect-[4/5] max-w-[220px]" />
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Button label" htmlFor="b-cta">
              <input id="b-cta" value={f.ctaLabel ?? ""} maxLength={40} onChange={(e) => set("ctaLabel", e.target.value)} className={inputSm} />
            </Field>
            <Field label="Button link" htmlFor="b-href">
              <input id="b-href" value={f.ctaHref ?? ""} maxLength={300} onChange={(e) => set("ctaHref", e.target.value)} className={cn(inputSm, "font-mono !text-[12.5px]")} placeholder="/shop?category=…" />
            </Field>
          </div>
          <Field label="Accent colour">
            <ColorPicker value={f.accent} onChange={(v) => set("accent", v)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Sort order" htmlFor="b-sort">
              <input id="b-sort" type="number" value={f.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value) || 0)} className={inputSm} />
            </Field>
            <Field label="Show from" htmlFor="b-start">
              <input id="b-start" type="datetime-local" value={f.startsAt} onChange={(e) => set("startsAt", e.target.value)} className={cn(inputSm, "[color-scheme:dark]")} />
            </Field>
            <Field label="Show until" htmlFor="b-end">
              <input id="b-end" type="datetime-local" value={f.endsAt} onChange={(e) => set("endsAt", e.target.value)} className={cn(inputSm, "[color-scheme:dark]")} />
            </Field>
          </div>
          <Toggle checked={f.isActive} onChange={(v) => set("isActive", v)} label="Active" description="Shown on the storefront within its schedule" className="rounded-2xl border border-white/[0.06] bg-graphite/50 p-4" />
        </div>
      </Drawer>
      {dialog}
    </div>
  );
}
