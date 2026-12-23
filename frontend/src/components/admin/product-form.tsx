"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Check, Copy, Leaf, Plus, Save, Trash2 } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import type { Category, Goal, ProductDetail } from "@/lib/types";
import { cn, formatPrice, slugify } from "@/lib/utils";
import { Checkbox, Field, ImageGallery, inputSm, ListEditor, MoneyInput, PairListEditor, TagInput, Toggle } from "./controls";
import { MarkdownEditor } from "./markdown-editor";
import { AdminThumb } from "./thumb";

type VariantRow = {
  key: string;
  id?: string;
  sku: string;
  flavour: string;
  size: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  lowStockThreshold: number;
  weightGrams: number | null;
  image: string | null;
  isActive: boolean;
};

type FormState = {
  name: string;
  slug: string;
  categoryId: string;
  tagline: string;
  shortDescription: string;
  description: string;
  images: string[];
  highlights: string[];
  nutrition: { label: string; value: string }[];
  servingSize: string;
  ingredients: string;
  howToUse: string[];
  faqs: { q: string; a: string }[];
  goals: string[];
  tags: string[];
  badge: string;
  isVeg: boolean;
  featured: boolean;
  isActive: boolean;
  metaTitle: string;
  metaDescription: string;
  sortOrder: number;
  variants: VariantRow[];
};

let seq = 0;
const key = () => `v${++seq}${Math.random().toString(36).slice(2, 6)}`;

function blankVariant(): VariantRow {
  return { key: key(), sku: "", flavour: "", size: "", price: 0, compareAtPrice: null, stock: 0, lowStockThreshold: 10, weightGrams: null, image: null, isActive: true };
}

function initial(p?: ProductDetail): FormState {
  if (!p) {
    return {
      name: "", slug: "", categoryId: "", tagline: "", shortDescription: "", description: "", images: [], highlights: [],
      nutrition: [], servingSize: "", ingredients: "", howToUse: [], faqs: [], goals: [], tags: [], badge: "", isVeg: true,
      featured: false, isActive: true, metaTitle: "", metaDescription: "", sortOrder: 0, variants: [blankVariant()],
    };
  }
  return {
    name: p.name,
    slug: p.slug,
    categoryId: p.category?.id ?? "",
    tagline: p.tagline ?? "",
    shortDescription: p.shortDescription ?? "",
    description: p.description ?? "",
    images: p.images ?? [],
    highlights: p.highlights ?? [],
    nutrition: (p.nutrition ?? []).map((n) => ({ label: String(n.label ?? ""), value: String(n.value ?? "") })),
    servingSize: p.servingSize ?? "",
    ingredients: p.ingredients ?? "",
    howToUse: p.howToUse ?? [],
    faqs: (p.faqs ?? []).map((f) => ({ q: String(f.q ?? ""), a: String(f.a ?? "") })),
    goals: p.goals ?? [],
    tags: p.tags ?? [],
    badge: p.badge ?? "",
    isVeg: p.isVeg,
    featured: p.featured,
    isActive: p.isActive,
    metaTitle: p.metaTitle ?? "",
    metaDescription: p.metaDescription ?? "",
    sortOrder: p.sortOrder ?? 0,
    variants: p.variants.map((v) => ({
      key: v.id,
      id: v.id,
      sku: v.sku,
      flavour: v.flavour ?? "",
      size: v.size ?? "",
      price: v.price,
      compareAtPrice: v.compareAtPrice,
      stock: v.stock,
      lowStockThreshold: v.lowStockThreshold,
      weightGrams: v.weightGrams,
      image: v.image,
      isActive: v.isActive,
    })),
  };
}

const SECTIONS = [
  { id: "basics", label: "Basics" },
  { id: "media", label: "Media" },
  { id: "variants", label: "Variants" },
  { id: "details", label: "Details" },
  { id: "seo", label: "SEO" },
];

export function ProductForm({ product, categories, goals }: { product?: ProductDetail; categories: Category[]; goals: Goal[] }) {
  const router = useRouter();
  const [f, setF] = useState<FormState>(() => initial(product));
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));
  const setVariant = (i: number, patch: Partial<VariantRow>) =>
    setF((s) => ({ ...s, variants: s.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) }));

  const totalStock = f.variants.reduce((a, v) => a + (v.isActive ? v.stock : 0), 0);
  const priceRange = useMemo(() => {
    const ps = f.variants.filter((v) => v.isActive).map((v) => v.price);
    if (!ps.length) return "—";
    const lo = Math.min(...ps);
    const hi = Math.max(...ps);
    return lo === hi ? formatPrice(lo) : `${formatPrice(lo)} – ${formatPrice(hi)}`;
  }, [f.variants]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = "Enter a product name";
    if (!f.variants.length) e.variants = "Add at least one variant";
    const skus = f.variants.map((v) => v.sku.trim().toUpperCase());
    f.variants.forEach((v, i) => {
      if (v.sku.trim().length < 2) e[`sku${i}`] = "SKU required";
      else if (skus.indexOf(skus[i]) !== i) e[`sku${i}`] = "Duplicate SKU";
      if (v.compareAtPrice !== null && v.compareAtPrice > 0 && v.compareAtPrice <= v.price) e[`cmp${i}`] = "Must be above price";
    });
    if (f.badge.length > 30) e.badge = "Keep the badge under 30 characters";
    setErrors(e);
    return e;
  };

  const save = async () => {
    const e = validate();
    if (Object.keys(e).length) {
      toast.error("Please fix the highlighted fields");
      document.getElementById(e.name ? "basics" : "variants")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const body = {
      name: f.name.trim(),
      slug: f.slug.trim() || null,
      categoryId: f.categoryId || null,
      tagline: f.tagline.trim() || null,
      shortDescription: f.shortDescription.trim() || null,
      description: f.description,
      images: f.images,
      highlights: f.highlights.map((h) => h.trim()).filter(Boolean),
      nutrition: f.nutrition.filter((n) => n.label.trim()),
      servingSize: f.servingSize.trim() || null,
      ingredients: f.ingredients.trim() || null,
      howToUse: f.howToUse.map((h) => h.trim()).filter(Boolean),
      faqs: f.faqs.filter((q) => q.q.trim() && q.a.trim()),
      goals: f.goals,
      tags: f.tags,
      badge: f.badge.trim() || null,
      isVeg: f.isVeg,
      featured: f.featured,
      isActive: f.isActive,
      metaTitle: f.metaTitle.trim() || null,
      metaDescription: f.metaDescription.trim() || null,
      sortOrder: f.sortOrder,
      variants: f.variants.map((v) => ({
        id: v.id ?? null,
        sku: v.sku.trim().toUpperCase(),
        flavour: v.flavour.trim() || null,
        size: v.size.trim() || null,
        price: v.price,
        compareAtPrice: v.compareAtPrice || null,
        stock: v.stock,
        lowStockThreshold: v.lowStockThreshold,
        weightGrams: v.weightGrams,
        image: v.image,
        isActive: v.isActive,
      })),
    };
    setSaving(true);
    const res = product
      ? await adminMutate<ProductDetail>(`/api/admin/products/${product.id}`, "PUT", body, ["/admin/products", "/shop", "/", `/product/${product.slug}`])
      : await adminMutate<ProductDetail>("/api/admin/products", "POST", body, ["/admin/products", "/shop", "/"]);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    if (product) {
      toast.success("Product saved");
      setF(initial(res.data));
      router.refresh();
    } else {
      toast.success(`${res.data.name} created`);
      router.push(`/admin/products/${res.data.id}`);
    }
  };

  const seoTitle = f.metaTitle || `${f.name || "Product name"} | Supremo Nutrition`;
  const seoDesc = f.metaDescription || f.shortDescription || f.tagline || "Add a meta description to control how this product appears in search results.";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="pb-24"
    >
      <nav className="sticky top-16 z-30 -mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-white/[0.05] bg-night/85 px-4 py-2 backdrop-blur scrollbar-none sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="shrink-0 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold text-smoke hover:bg-white/5 hover:text-bone">
            {s.label}
          </a>
        ))}
      </nav>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Section id="basics" title="Basics" description="What shoppers see first.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Product name" error={errors.name} className="sm:col-span-2" htmlFor="p-name">
                <input
                  id="p-name"
                  value={f.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setF((s) => ({ ...s, name, slug: slugTouched ? s.slug : slugify(name) }));
                  }}
                  placeholder="Ultimate Creatine Powder"
                  className={cn(inputSm, errors.name && "!border-danger")}
                />
              </Field>
              <Field label="URL slug" hint={`/product/${f.slug || slugify(f.name) || "…"}`} htmlFor="p-slug">
                <input
                  id="p-slug"
                  value={f.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set("slug", slugify(e.target.value));
                  }}
                  className={cn(inputSm, "font-mono")}
                />
              </Field>
              <Field label="Tagline" aside={`${f.tagline.length}/255`} htmlFor="p-tag">
                <input id="p-tag" value={f.tagline} maxLength={255} onChange={(e) => set("tagline", e.target.value)} placeholder="Micronised for rapid absorption" className={inputSm} />
              </Field>
              <Field label="Short description" className="sm:col-span-2" hint="Shown near the price and in product cards." htmlFor="p-short">
                <textarea id="p-short" rows={3} value={f.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} className={cn(inputSm, "!h-auto py-2.5")} />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <MarkdownEditor value={f.description} onChange={(v) => set("description", v)} />
              </Field>
            </div>
          </Section>

          <Section id="media" title="Media" description="Transparent WEBP renders look best on the dark storefront.">
            <ImageGallery images={f.images} onChange={(v) => set("images", v)} />
          </Section>

          <Section
            id="variants"
            title="Variants"
            description="Each flavour / size combination is a variant with its own SKU, price and stock."
            actions={
              <Button type="button" size="sm" variant="outline" onClick={() => set("variants", [...f.variants, blankVariant()])}>
                <Plus className="size-3.5" /> Add variant
              </Button>
            }
          >
            {errors.variants && <p className="mb-3 text-[12px] text-danger">{errors.variants}</p>}
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[1080px] text-left text-[13px]">
                <thead>
                  <tr className="font-mono text-[10px] uppercase tracking-[0.14em] text-smoke">
                    <th className="px-2 pb-2 pl-5 font-medium">SKU</th>
                    <th className="px-2 pb-2 font-medium">Flavour</th>
                    <th className="px-2 pb-2 font-medium">Size</th>
                    <th className="px-2 pb-2 font-medium">Price</th>
                    <th className="px-2 pb-2 font-medium">Compare at</th>
                    <th className="px-2 pb-2 font-medium">Stock</th>
                    <th className="px-2 pb-2 font-medium">Low at</th>
                    <th className="px-2 pb-2 font-medium">Weight g</th>
                    <th className="px-2 pb-2 font-medium">Image</th>
                    <th className="px-2 pb-2 text-center font-medium">Active</th>
                    <th className="px-2 pb-2 pr-5" />
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {f.variants.map((v, i) => (
                      <motion.tr
                        key={v.key}
                        layout
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={cn("border-t border-white/[0.04] align-top", !v.isActive && "opacity-60")}
                      >
                        <td className="px-2 py-2 pl-5">
                          <input
                            value={v.sku}
                            onChange={(e) => setVariant(i, { sku: e.target.value.toUpperCase() })}
                            placeholder="SN-CRE-300"
                            aria-label="SKU"
                            className={cn(inputSm, "w-36 font-mono !text-[12px]", errors[`sku${i}`] && "!border-danger")}
                          />
                          {errors[`sku${i}`] && <p className="mt-1 text-[11px] text-danger">{errors[`sku${i}`]}</p>}
                        </td>
                        <td className="px-2 py-2">
                          <input value={v.flavour} onChange={(e) => setVariant(i, { flavour: e.target.value })} placeholder="Unflavoured" aria-label="Flavour" className={cn(inputSm, "w-32")} />
                        </td>
                        <td className="px-2 py-2">
                          <input value={v.size} onChange={(e) => setVariant(i, { size: e.target.value })} placeholder="300 g" aria-label="Size" className={cn(inputSm, "w-24")} />
                        </td>
                        <td className="px-2 py-2">
                          <MoneyInput value={v.price} onChange={(p) => setVariant(i, { price: p ?? 0 })} className="w-28" />
                        </td>
                        <td className="px-2 py-2">
                          <MoneyInput nullable value={v.compareAtPrice} onChange={(p) => setVariant(i, { compareAtPrice: p })} placeholder="—" className="w-28" />
                          {errors[`cmp${i}`] && <p className="mt-1 text-[11px] text-danger">{errors[`cmp${i}`]}</p>}
                        </td>
                        <td className="px-2 py-2">
                          <input type="number" min={0} value={v.stock} onChange={(e) => setVariant(i, { stock: Math.max(0, Number(e.target.value) || 0) })} aria-label="Stock" className={cn(inputSm, "w-20 tabular-nums")} />
                        </td>
                        <td className="px-2 py-2">
                          <input type="number" min={0} value={v.lowStockThreshold} onChange={(e) => setVariant(i, { lowStockThreshold: Math.max(0, Number(e.target.value) || 0) })} aria-label="Low stock threshold" className={cn(inputSm, "w-16 tabular-nums")} />
                        </td>
                        <td className="px-2 py-2">
                          <input type="number" min={0} value={v.weightGrams ?? ""} onChange={(e) => setVariant(i, { weightGrams: e.target.value ? Math.max(0, Number(e.target.value)) : null })} aria-label="Weight in grams" className={cn(inputSm, "w-20 tabular-nums")} />
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex items-center gap-2">
                            <AdminThumb src={v.image ?? f.images[0]} alt="" size={40} className={cn(!v.image && "opacity-50")} />
                            <select value={v.image ?? ""} onChange={(e) => setVariant(i, { image: e.target.value || null })} aria-label="Variant image" className={cn(inputSm, "w-28 !pr-8 !text-[12px]")}>
                              <option value="">Main image</option>
                              {f.images.map((src, j) => (
                                <option key={src + j} value={src}>
                                  Image {j + 1}
                                </option>
                              ))}
                              {v.image && !f.images.includes(v.image) && <option value={v.image}>Custom</option>}
                            </select>
                          </div>
                        </td>
                        <td className="px-2 py-2 text-center">
                          <div className="inline-flex pt-2">
                            <Toggle size="sm" checked={v.isActive} onChange={(b) => setVariant(i, { isActive: b })} />
                          </div>
                        </td>
                        <td className="px-2 py-2 pr-5">
                          <div className="flex pt-1">
                            <button
                              type="button"
                              onClick={() => setF((s) => ({ ...s, variants: [...s.variants.slice(0, i + 1), { ...v, key: key(), id: undefined, sku: v.sku ? `${v.sku}-COPY` : "", stock: 0 }, ...s.variants.slice(i + 1)] }))}
                              className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone"
                              aria-label="Duplicate variant"
                              title="Duplicate"
                            >
                              <Copy className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={f.variants.length <= 1}
                              onClick={() => set("variants", f.variants.filter((_, j) => j !== i))}
                              className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-danger/10 hover:text-danger disabled:opacity-30"
                              aria-label="Remove variant"
                              title={f.variants.length <= 1 ? "A product needs at least one variant" : "Remove"}
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-t border-white/[0.05] pt-4 text-[12.5px] text-smoke">
              <span>
                Price range <span className="font-semibold text-bone">{priceRange}</span>
              </span>
              <span>
                Total stock <span className="font-semibold tabular-nums text-bone">{totalStock}</span>
              </span>
              {product && <span>Stock edits here are recorded in the inventory ledger as adjustments.</span>}
            </div>
          </Section>

          <Section id="details" title="Product details" description="Highlights, nutrition and usage shown on the product page.">
            <div className="grid gap-6 lg:grid-cols-2">
              <Field label="Highlights">
                <ListEditor items={f.highlights} onChange={(v) => set("highlights", v)} placeholder="5 g pure creatine monohydrate per serving" addLabel="Add highlight" />
              </Field>
              <Field label="How to use">
                <ListEditor numbered items={f.howToUse} onChange={(v) => set("howToUse", v)} placeholder="Mix one scoop with 250 ml water" addLabel="Add step" />
              </Field>
              <Field label="Serving size" htmlFor="p-serv">
                <input id="p-serv" value={f.servingSize} onChange={(e) => set("servingSize", e.target.value)} placeholder="1 scoop (5 g)" className={inputSm} />
              </Field>
              <Field label="Nutrition facts" className="lg:row-span-2">
                <PairListEditor
                  rows={f.nutrition}
                  onChange={(v) => set("nutrition", v)}
                  fields={[
                    { key: "label", placeholder: "Creatine monohydrate" },
                    { key: "value", placeholder: "5 g" },
                  ]}
                  addLabel="Add nutrient"
                />
              </Field>
              <Field label="Ingredients" htmlFor="p-ing">
                <textarea id="p-ing" rows={4} value={f.ingredients} onChange={(e) => set("ingredients", e.target.value)} className={cn(inputSm, "!h-auto py-2.5")} />
              </Field>
              <Field label="FAQs" className="lg:col-span-2">
                <PairListEditor
                  rows={f.faqs}
                  onChange={(v) => set("faqs", v)}
                  fields={[
                    { key: "q", placeholder: "Question", className: "font-semibold" },
                    { key: "a", placeholder: "Answer", multiline: true },
                  ]}
                  addLabel="Add FAQ"
                />
              </Field>
            </div>
          </Section>

          <Section id="seo" title="Search engine listing" description="Leave blank to use the product name and short description.">
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-4">
                <Field label="Meta title" aside={<span className={cn(f.metaTitle.length > 60 && "text-warning")}>{f.metaTitle.length}/60</span>} htmlFor="p-mt">
                  <input id="p-mt" value={f.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} className={inputSm} />
                </Field>
                <Field label="Meta description" aside={<span className={cn(f.metaDescription.length > 160 && "text-warning")}>{f.metaDescription.length}/160</span>} htmlFor="p-md">
                  <textarea id="p-md" rows={4} value={f.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} className={cn(inputSm, "!h-auto py-2.5")} />
                </Field>
              </div>
              <div>
                <p className="label">Google preview</p>
                <div className="rounded-2xl bg-white p-5 font-[arial,sans-serif]">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-7 place-items-center rounded-full bg-[#f1f3f4] text-[11px] font-black text-[#ff5b1f]">S</span>
                    <div className="leading-tight">
                      <p className="text-[13px] text-[#202124]">Supremo Nutrition</p>
                      <p className="text-[11.5px] text-[#4d5156]">supremonutrition.com › product › {f.slug || slugify(f.name) || "…"}</p>
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-1 text-[19px] leading-snug text-[#1a0dab]">{seoTitle}</p>
                  <p className="mt-1 line-clamp-2 text-[13.5px] leading-snug text-[#4d5156]">{seoDesc}</p>
                </div>
              </div>
            </div>
          </Section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 xl:sticky xl:top-32 xl:self-start">
          <Section title="Status">
            <div className="space-y-4">
              <Toggle checked={f.isActive} onChange={(v) => set("isActive", v)} label="Active" description="Visible and purchasable on the store" />
              <Toggle checked={f.featured} onChange={(v) => set("featured", v)} label="Featured" description="Shown in homepage spotlights" />
              <Toggle checked={f.isVeg} onChange={(v) => set("isVeg", v)} label={<span className="inline-flex items-center gap-1.5"><Leaf className="size-3.5 text-volt" /> Vegan</span>} description="Plant-based formula" />
            </div>
          </Section>
          <Section title="Organisation">
            <div className="space-y-4">
              <Field label="Category" htmlFor="p-cat">
                <select id="p-cat" value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={inputSm}>
                  <option value="">Uncategorised</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Goals">
                <div className="flex flex-wrap gap-1.5">
                  {goals.map((g) => {
                    const on = f.goals.includes(g.slug);
                    return (
                      <button
                        key={g.slug}
                        type="button"
                        onClick={() => set("goals", on ? f.goals.filter((x) => x !== g.slug) : [...f.goals, g.slug])}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-semibold transition-colors",
                          on ? "border-flame/50 bg-flame/15 text-flame" : "border-white/10 text-mist hover:border-white/25",
                        )}
                      >
                        {on && <Check className="size-3" />}
                        {g.name}
                      </button>
                    );
                  })}
                </div>
              </Field>
              <Field label="Tags" hint="Used by search. Press Enter or comma to add.">
                <TagInput value={f.tags} onChange={(v) => set("tags", v)} />
              </Field>
              <Field label="Badge" error={errors.badge} hint="e.g. Bestseller, New, -20%" htmlFor="p-badge">
                <input id="p-badge" value={f.badge} maxLength={30} onChange={(e) => set("badge", e.target.value)} className={inputSm} />
              </Field>
              <Field label="Sort order" hint="Lower numbers show first" htmlFor="p-sort">
                <input id="p-sort" type="number" value={f.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value) || 0)} className={cn(inputSm, "tabular-nums")} />
              </Field>
            </div>
          </Section>
          <Section title="Summary">
            <div className="flex items-center gap-3">
              <AdminThumb src={f.images[0]} alt={f.name} size={64} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{f.name || "Untitled product"}</p>
                <p className="text-[12.5px] text-smoke">{priceRange} · {totalStock} in stock</p>
                <p className="text-[12.5px] text-smoke">{f.variants.length} variant{f.variants.length === 1 ? "" : "s"} · {f.images.length} image{f.images.length === 1 ? "" : "s"}</p>
              </div>
            </div>
          </Section>
        </aside>
      </div>

      <div className="glass fixed inset-x-0 bottom-0 z-40 border-x-0 border-b-0 lg:left-auto lg:w-[calc(100%-var(--admin-sidebar,0px))]">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Checkbox checked={f.isActive} onChange={(v) => set("isActive", v)} label={f.isActive ? "Publish on save" : "Save as draft"} />
          <div className="flex gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => router.push("/admin/products")}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              {!saving && <Save className="size-3.5" />} {product ? "Save changes" : "Create product"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}

function Section({
  id,
  title,
  description,
  actions,
  children,
}: {
  id?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-32 rounded-2xl border border-white/[0.06] bg-graphite/70 p-5">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[15px] font-extrabold uppercase tracking-wide">{title}</h2>
          {description && <p className="mt-0.5 text-[12.5px] text-smoke">{description}</p>}
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}
