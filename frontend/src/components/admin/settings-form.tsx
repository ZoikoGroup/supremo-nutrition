"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AtSign, Briefcase, Camera, CirclePlay, Megaphone, Music2, Percent, Pin, Save, Store, ThumbsUp, type LucideIcon } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Field, inputSm, ListEditor, MoneyInput, PairListEditor, Toggle } from "./controls";
import { PageHeader } from "./ui";
import { useMutation } from "./use-mutation";

/** GET/PUT /api/admin/settings uses snake_case keys (backend/app/store_settings.py). */
export type RawSettings = {
  store_name: string;
  tagline: string;
  support_email: string;
  support_phone: string;
  whatsapp: string;
  address: string;
  vat_rate: number;
  cod_enabled: boolean;
  cod_fee: number;
  cod_max_order: number;
  return_window_days: number;
  low_stock_threshold: number;
  announcement: string[];
  social: Record<string, string>;
  home_stats: { value: string; label: string }[];
};

const SOCIAL: { key: string; label: string; icon: LucideIcon }[] = [
  { key: "instagram", label: "Instagram", icon: Camera },
  { key: "facebook", label: "Facebook", icon: ThumbsUp },
  { key: "youtube", label: "YouTube", icon: CirclePlay },
  { key: "x", label: "X (Twitter)", icon: AtSign },
  { key: "tiktok", label: "TikTok", icon: Music2 },
  { key: "pinterest", label: "Pinterest", icon: Pin },
  { key: "linkedin", label: "LinkedIn", icon: Briefcase },
];

export function SettingsForm({ settings }: { settings: RawSettings }) {
  const { busy, run } = useMutation();
  const [s, setS] = useState<RawSettings>({ ...settings, social: { ...settings.social }, announcement: [...(settings.announcement ?? [])], home_stats: [...(settings.home_stats ?? [])] });
  const set = <K extends keyof RawSettings>(k: K, v: RawSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(s) !== JSON.stringify(settings);

  const save = () => {
    if (!s.store_name.trim()) return toast.error("Store name is required");
    if (!/^\S+@\S+\.\S+$/.test(s.support_email)) return toast.error("Enter a valid support email");
    const body: RawSettings = {
      ...s,
      announcement: s.announcement.map((a) => a.trim()).filter(Boolean),
      home_stats: s.home_stats.filter((h) => h.value.trim() || h.label.trim()),
      social: Object.fromEntries(Object.entries(s.social).map(([k, v]) => [k, v.trim()])),
    };
    run("save", () => adminMutate("/api/admin/settings", "PUT", body, ["/", "/admin/settings"]), { success: "Settings saved — the storefront updates within 30 seconds", onSuccess: () => setS(body) });
  };

  return (
    <div className="pb-24">
      <PageHeader eyebrow="Configuration" title="Store settings" description="Business details, checkout rules and storefront content." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card icon={Store} title="Store details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Store name" htmlFor="s-name">
              <input id="s-name" value={s.store_name} onChange={(e) => set("store_name", e.target.value)} className={inputSm} />
            </Field>
            <Field label="Tagline" htmlFor="s-tag">
              <input id="s-tag" value={s.tagline} onChange={(e) => set("tagline", e.target.value)} className={inputSm} />
            </Field>
            <Field label="Business address" className="sm:col-span-2" htmlFor="s-addr">
              <textarea id="s-addr" rows={2} value={s.address} onChange={(e) => set("address", e.target.value)} className={cn(inputSm, "!h-auto py-2.5")} />
            </Field>
            <Field label="Support email" htmlFor="s-email">
              <input id="s-email" type="email" value={s.support_email} onChange={(e) => set("support_email", e.target.value)} className={inputSm} />
            </Field>
            <Field label="Support phone" htmlFor="s-phone">
              <input id="s-phone" value={s.support_phone} onChange={(e) => set("support_phone", e.target.value)} className={inputSm} />
            </Field>
            <Field label="WhatsApp number" hint="Optional — shows a chat link in the footer" htmlFor="s-wa">
              <input id="s-wa" value={s.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="+44…" className={inputSm} />
            </Field>
          </div>
        </Card>

        <Card icon={Percent} title="Tax, checkout & stock">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="VAT rate" hint="Included in prices" htmlFor="s-vat">
              <div className="relative">
                <input id="s-vat" type="number" min={0} max={100} step="0.5" value={s.vat_rate} onChange={(e) => set("vat_rate", Number(e.target.value) || 0)} className={cn(inputSm, "pr-8 tabular-nums")} />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-smoke">%</span>
              </div>
            </Field>
            <Field label="Return window" hint="Days after delivery" htmlFor="s-ret">
              <input id="s-ret" type="number" min={0} value={s.return_window_days} onChange={(e) => set("return_window_days", Math.max(0, Number(e.target.value) || 0))} className={cn(inputSm, "tabular-nums")} />
            </Field>
            <Field label="Low-stock alert" hint="Default threshold" htmlFor="s-low">
              <input id="s-low" type="number" min={0} value={s.low_stock_threshold} onChange={(e) => set("low_stock_threshold", Math.max(0, Number(e.target.value) || 0))} className={cn(inputSm, "tabular-nums")} />
            </Field>
          </div>
          <div className="mt-5 space-y-4 rounded-2xl border border-white/[0.06] bg-coal/50 p-4">
            <Toggle checked={s.cod_enabled} onChange={(v) => set("cod_enabled", v)} label="Cash on delivery" description="Let customers pay the courier on delivery" />
            <div className={cn("grid gap-4 sm:grid-cols-2 transition-opacity", !s.cod_enabled && "pointer-events-none opacity-40")}>
              <Field label="COD fee">
                <MoneyInput value={s.cod_fee} onChange={(v) => set("cod_fee", v ?? 0)} disabled={!s.cod_enabled} />
              </Field>
              <Field label="COD max order" hint="COD offered below this total">
                <MoneyInput value={s.cod_max_order} onChange={(v) => set("cod_max_order", v ?? 0)} disabled={!s.cod_enabled} />
              </Field>
            </div>
          </div>
        </Card>

        <Card icon={Megaphone} title="Announcement bar" description="Messages rotate in the bar above the storefront header.">
          <ListEditor items={s.announcement} onChange={(v) => set("announcement", v)} placeholder="Free UK delivery on orders over £40" addLabel="Add message" />
          {s.announcement.filter(Boolean).length > 0 && (
            <div className="mt-4 overflow-hidden rounded-xl bg-flame px-4 py-2 text-center text-[11px] font-bold uppercase tracking-[0.14em] text-night">
              {s.announcement.filter(Boolean)[0]}
            </div>
          )}
        </Card>

        <Card title="Social links">
          <div className="space-y-3">
            {SOCIAL.map(({ key, label, icon: Icon }) => (
              <div key={key} className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-iron text-mist" title={label}>
                  <Icon className="size-4" />
                </span>
                <input
                  aria-label={label}
                  value={s.social[key] ?? ""}
                  onChange={(e) => set("social", { ...s.social, [key]: e.target.value })}
                  placeholder={`https://… (${label})`}
                  className={inputSm}
                />
              </div>
            ))}
          </div>
        </Card>

        <Card title="Homepage stats" description="The proof points shown in the homepage trust strip." className="xl:col-span-2">
          <PairListEditor
            rows={s.home_stats}
            onChange={(v) => set("home_stats", v)}
            fields={[
              { key: "value", placeholder: "HACCP", className: "font-display font-extrabold uppercase" },
              { key: "label", placeholder: "Certified production" },
            ]}
            addLabel="Add stat"
          />
          {s.home_stats.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.06] md:grid-cols-4">
              {s.home_stats.slice(0, 4).map((h, i) => (
                <div key={i} className="bg-coal p-4 text-center">
                  <p className="spectrum-text font-display text-2xl font-black uppercase">{h.value || "—"}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-wider text-smoke">{h.label}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="glass fixed inset-x-0 bottom-0 z-40 border-x-0 border-b-0 lg:left-auto lg:w-[calc(100%-var(--admin-sidebar,0px))]">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <p className={cn("text-[13px]", dirty ? "font-semibold text-warning" : "text-smoke")}>{dirty ? "You have unsaved changes" : "All changes saved"}</p>
          <div className="flex gap-2">
            {dirty && (
              <Button variant="ghost" size="sm" onClick={() => setS(settings)}>
                Discard
              </Button>
            )}
            <Button size="sm" onClick={save} loading={busy === "save"} disabled={!dirty}>
              <Save className="size-3.5" /> Save settings
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Card({ icon: Icon, title, description, children, className }: { icon?: LucideIcon; title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-white/[0.06] bg-graphite/70 p-5", className)}>
      <header className="mb-4 flex items-center gap-3">
        {Icon && (
          <span className="grid size-9 place-items-center rounded-xl bg-flame/10 text-flame">
            <Icon className="size-4" />
          </span>
        )}
        <div>
          <h2 className="font-display text-[15px] font-extrabold uppercase tracking-wide">{title}</h2>
          {description && <p className="text-[12.5px] text-smoke">{description}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}
