"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Building2, Check, CheckCircle2, ClipboardList, Minus, Package, Plus, Send, UserRound } from "lucide-react";
import { toast } from "sonner";
import { applyPartner } from "@/app/actions/store";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/ui/product-image";
import { COUNTRIES } from "@/lib/countries";
import type { ProductCardData } from "@/lib/types";
import { cn } from "@/lib/utils";

const BUSINESS_TYPES = [
  "Retail store",
  "Pharmacy / chemist",
  "Gym or fitness centre",
  "Health food store",
  "Online retailer / marketplace",
  "Wholesaler / importer",
  "Clinic or healthcare practice",
  "Other",
];

function Section({ n, icon: Icon, title, sub, children }: { n: string; icon: React.ComponentType<{ className?: string }>; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <fieldset className="card relative overflow-hidden p-6 sm:p-8">
      <legend className="sr-only">{title}</legend>
      <div className="mb-6 flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/[0.06] text-flame"><Icon className="size-5" /></span>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-smoke">Step {n}</p>
          <h2 className="font-display text-xl font-black uppercase" style={{ fontStretch: "85%" }}>{title}</h2>
          {sub && <p className="mt-1 text-sm text-mist">{sub}</p>}
        </div>
      </div>
      {children}
    </fieldset>
  );
}

function Field({ id, label, optional, className, children }: { id: string; label: string; optional?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label className="label" htmlFor={id}>
        {label} {optional ? <span className="font-normal text-smoke">(optional)</span> : <span className="text-flame" aria-hidden>*</span>}
      </label>
      {children}
    </div>
  );
}

/** Wholesale application: company, contact, products of interest with indicative quantities. */
export function DistributorApplication({ products }: { products: ProductCardData[] }) {
  const [pending, start] = useTransition();
  const [reference, setReference] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [cat, setCat] = useState("all");

  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    products.forEach((p) => p.category && seen.set(p.category.slug, p.category.name));
    return [...seen];
  }, [products]);
  const shown = cat === "all" ? products : products.filter((p) => p.category?.slug === cat);
  const count = Object.keys(picked).length;
  const units = Object.values(picked).reduce((a, b) => a + b, 0);

  const toggle = (slug: string) =>
    setPicked((m) => {
      const next = { ...m };
      if (next[slug]) delete next[slug];
      else next[slug] = 24;
      return next;
    });
  const setQty = (slug: string, q: number) => setPicked((m) => ({ ...m, [slug]: Math.max(1, Math.min(100000, Math.round(q) || 1)) }));

  const submit = (f: FormData) => {
    const get = (k: string) => String(f.get(k) ?? "").trim();
    start(async () => {
      const res = await applyPartner({
        kind: "DISTRIBUTOR",
        companyName: get("companyName"),
        companyEmail: get("companyEmail"),
        companyPhone: get("companyPhone"),
        address: get("address"),
        city: get("city"),
        postCode: get("postCode"),
        country: get("country"),
        businessType: get("businessType"),
        website: get("website"),
        contactPerson: get("contactPerson"),
        position: get("position"),
        phone: get("phone"),
        email: get("email"),
        products: Object.entries(picked).map(([slug, quantity]) => ({ slug, quantity })),
        comments: get("comments"),
      });
      if (res.ok) {
        setReference(res.data.reference);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else toast.error(res.error);
    });
  };

  return (
    <AnimatePresence mode="wait">
      {reference ? (
        <motion.div key="done" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card relative mx-auto max-w-2xl overflow-hidden p-10 text-center sm:p-14">
          <div aria-hidden className="spectrum absolute inset-x-0 top-0 h-1" />
          <CheckCircle2 className="mx-auto size-16 text-volt" />
          <h2 className="h-display mt-6 text-4xl">Application received</h2>
          <p className="mx-auto mt-4 max-w-md text-mist">
            Thank you. Our partnerships team will review your details and contact you within two working days. A confirmation has been sent to your company email.
          </p>
          <p className="mt-8 font-mono text-xs uppercase tracking-[0.25em] text-smoke">Your reference</p>
          <p className="spectrum-text mt-1 font-display text-3xl font-black">{reference}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/shop" className="rounded-full bg-bone px-6 py-3 text-sm font-bold text-night">Browse the range</Link>
            <Link href="/distributor" className="rounded-full border border-white/15 px-6 py-3 text-sm font-bold">Back to distributor programme</Link>
          </div>
        </motion.div>
      ) : (
        <motion.form key="form" action={submit} exit={{ opacity: 0 }} className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <div className="grid gap-6">
            <Section n="01" icon={Building2} title="Company details" sub="Tell us about the business that will distribute Supremo Nutrition.">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="companyName" label="Company name">
                  <input id="companyName" name="companyName" required minLength={2} maxLength={160} autoComplete="organization" className="input" />
                </Field>
                <Field id="businessType" label="Type of business">
                  <input id="businessType" name="businessType" required minLength={2} maxLength={120} list="business-types" className="input" placeholder="e.g. Pharmacy chain" />
                  <datalist id="business-types">{BUSINESS_TYPES.map((b) => <option key={b} value={b} />)}</datalist>
                </Field>
                <Field id="companyEmail" label="Company email">
                  <input id="companyEmail" name="companyEmail" type="email" required autoComplete="email" className="input" />
                </Field>
                <Field id="companyPhone" label="Company phone">
                  <input id="companyPhone" name="companyPhone" type="tel" required minLength={6} maxLength={40} autoComplete="tel" className="input" />
                </Field>
                <Field id="address" label="Address" className="sm:col-span-2">
                  <input id="address" name="address" required minLength={3} maxLength={255} autoComplete="street-address" className="input" />
                </Field>
                <Field id="city" label="City">
                  <input id="city" name="city" required minLength={2} maxLength={120} autoComplete="address-level2" className="input" />
                </Field>
                <Field id="postCode" label="Post code">
                  <input id="postCode" name="postCode" required minLength={2} maxLength={20} autoComplete="postal-code" className="input" />
                </Field>
                <Field id="country" label="Country">
                  <select id="country" name="country" required defaultValue="" className="input">
                    <option value="" disabled>Select your country</option>
                    {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
                <Field id="website" label="Website" optional>
                  <input id="website" name="website" type="url" maxLength={255} className="input" placeholder="https://" />
                </Field>
              </div>
            </Section>

            <Section n="02" icon={UserRound} title="Contact person" sub="Who should our partnerships team speak to?">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="contactPerson" label="Full name">
                  <input id="contactPerson" name="contactPerson" required minLength={2} maxLength={120} autoComplete="name" className="input" />
                </Field>
                <Field id="position" label="Position">
                  <input id="position" name="position" required minLength={2} maxLength={120} autoComplete="organization-title" className="input" placeholder="e.g. Purchasing manager" />
                </Field>
                <Field id="phone" label="Direct phone" optional>
                  <input id="phone" name="phone" type="tel" maxLength={40} className="input" />
                </Field>
                <Field id="email" label="Direct email" optional>
                  <input id="email" name="email" type="email" className="input" />
                </Field>
              </div>
            </Section>

            <Section n="03" icon={Package} title="Select products" sub="Choose the products you'd like to stock and an indicative opening quantity in units. You can change this later.">
              <div className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1">
                {[["all", "All products"] as const, ...categories].map(([slug, name]) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => setCat(slug)}
                    className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition-colors", cat === slug ? "border-bone bg-bone text-night" : "border-white/10 text-mist hover:border-white/30 hover:text-bone")}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {shown.map((p) => {
                  const on = picked[p.slug] !== undefined;
                  return (
                    <li key={p.slug} className={cn("flex items-center gap-3 rounded-2xl border p-3 transition-colors", on ? "border-flame/60 bg-flame/[0.06]" : "border-white/[0.08] bg-white/[0.02] hover:border-white/20")}>
                      <button type="button" onClick={() => toggle(p.slug)} aria-pressed={on} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <span className={cn("grid size-5 shrink-0 place-items-center rounded-md border transition-colors", on ? "border-flame bg-flame text-night" : "border-white/25")}>
                          {on && <Check className="size-3.5" strokeWidth={3} />}
                        </span>
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-iron">
                          <ProductImage src={p.image} alt="" fill sizes="48px" className="p-1" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{p.name}</span>
                          <span className="block truncate text-xs text-smoke">{p.category?.name}</span>
                        </span>
                      </button>
                      {on && (
                        <span className="flex shrink-0 items-center rounded-full border border-white/10 bg-night">
                          <button type="button" onClick={() => setQty(p.slug, picked[p.slug] - 6)} className="grid size-8 place-items-center text-mist hover:text-bone" aria-label={`Fewer ${p.name}`}><Minus className="size-3.5" /></button>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={picked[p.slug]}
                            onChange={(e) => setQty(p.slug, Number(e.target.value))}
                            className="w-12 bg-transparent text-center text-sm font-bold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
                            aria-label={`Quantity of ${p.name}`}
                          />
                          <button type="button" onClick={() => setQty(p.slug, picked[p.slug] + 6)} className="grid size-8 place-items-center text-mist hover:text-bone" aria-label={`More ${p.name}`}><Plus className="size-3.5" /></button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Section>

            <Section n="04" icon={ClipboardList} title="Anything else?">
              <Field id="comments" label="Comments" optional>
                <textarea id="comments" name="comments" rows={5} maxLength={5000} className="input" placeholder="Territory, existing customers, sales channels, expected volumes…" />
              </Field>
            </Section>
          </div>

          <aside className="card relative overflow-hidden p-6 lg:sticky lg:top-28">
            <div aria-hidden className="spectrum absolute inset-x-0 top-0 h-1" />
            <h2 className="font-display text-lg font-black uppercase">Your application</h2>
            <dl className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/[0.04] p-4">
                <dt className="text-[11px] uppercase tracking-widest text-smoke">Products</dt>
                <dd className="mt-1 font-display text-3xl font-black">{count}</dd>
              </div>
              <div className="rounded-2xl bg-white/[0.04] p-4">
                <dt className="text-[11px] uppercase tracking-widest text-smoke">Units</dt>
                <dd className="mt-1 font-display text-3xl font-black">{units}</dd>
              </div>
            </dl>
            {count > 0 && (
              <ul className="mt-4 max-h-56 space-y-2 overflow-y-auto pr-1 text-sm">
                {products.filter((p) => picked[p.slug]).map((p) => (
                  <li key={p.slug} className="flex justify-between gap-3">
                    <span className="truncate text-mist">{p.name}</span>
                    <span className="shrink-0 font-bold">× {picked[p.slug]}</span>
                  </li>
                ))}
              </ul>
            )}
            <Button type="submit" size="lg" variant="spectrum" loading={pending} className="mt-6 w-full">
              <Send className="size-4" /> Submit application
            </Button>
            <p className="mt-4 text-xs leading-relaxed text-smoke">
              Quantities are indicative — nothing is charged now. We&apos;ll use your details only to respond to this application.
            </p>
          </aside>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
