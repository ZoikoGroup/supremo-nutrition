"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { FolderTree, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { EmptyState, StatusBadge } from "@/components/ui/misc";
import type { Category } from "@/lib/types";
import { cn, slugify } from "@/lib/utils";
import { ColorPicker, Drawer, Field, ImageUploader, inputSm, Toggle, useConfirm } from "./controls";
import { AdminThumb } from "./thumb";
import { PageHeader } from "./ui";
import { useMutation } from "./use-mutation";

const REVALIDATE = ["/admin/categories", "/shop", "/"];

type Form = {
  name: string;
  slug: string;
  description: string;
  image: string | null;
  accent: string | null;
  parentId: string;
  sortOrder: number;
  isActive: boolean;
  featured: boolean;
};

const blank: Form = { name: "", slug: "", description: "", image: null, accent: "#ff5b1f", parentId: "", sortOrder: 0, isActive: true, featured: true };

export function CategoriesManager({ categories }: { categories: Category[] }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [f, setF] = useState<Form>(blank);
  const [slugTouched, setSlugTouched] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));

  const open = (c: Category | "new") => {
    setEditing(c);
    setSlugTouched(c !== "new");
    setF(
      c === "new"
        ? { ...blank, sortOrder: categories.length }
        : {
            name: c.name,
            slug: c.slug,
            description: c.description ?? "",
            image: c.image,
            accent: c.accent,
            parentId: c.parentId ?? "",
            sortOrder: c.sortOrder,
            isActive: c.isActive,
            featured: c.featured,
          },
    );
  };

  const save = async () => {
    if (f.name.trim().length < 2) return toast.error("Enter a category name");
    const body = {
      name: f.name.trim(),
      slug: f.slug || null,
      description: f.description.trim() || null,
      image: f.image,
      accent: f.accent,
      parentId: f.parentId || null,
      sortOrder: f.sortOrder,
      isActive: f.isActive,
      featured: f.featured,
    };
    const isNew = editing === "new";
    await run(
      "save",
      () => (isNew ? adminMutate("/api/admin/categories", "POST", body, REVALIDATE) : adminMutate(`/api/admin/categories/${(editing as Category).id}`, "PUT", body, REVALIDATE)),
      { success: isNew ? "Category created" : "Category saved", onSuccess: () => setEditing(null) },
    );
  };

  const nameOf = (id: string | null) => categories.find((c) => c.id === id)?.name;

  return (
    <div>
      <PageHeader
        eyebrow="Catalogue"
        title="Categories"
        description="Organise the shop. Featured categories appear on the homepage."
        actions={
          <Button size="sm" onClick={() => open("new")}>
            <Plus className="size-4" /> New category
          </Button>
        }
      />
      {categories.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((c, i) => (
            <motion.article
              key={c.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70 transition-colors hover:border-white/15"
              style={{ ["--stage" as string]: c.accent ?? "#ff5b1f" }}
            >
              <div className="stage relative h-36">
                {c.image && <AdminThumb src={c.image} alt={c.name} size={0} className="absolute inset-0 size-full rounded-none border-0 bg-transparent [background:none] transition-transform duration-500 group-hover:scale-105" />}
                <span className="absolute inset-x-0 bottom-0 h-1" style={{ background: c.accent ?? "#ff5b1f" }} />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  {!c.isActive && <StatusBadge status="VOID" label="Hidden" />}
                  {c.featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sun/15 px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-sun">
                      <Star className="size-3 fill-current" /> Featured
                    </span>
                  )}
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-lg font-extrabold uppercase">{c.name}</h3>
                    <p className="font-mono text-[11px] text-smoke">/{c.slug}{c.parentId && ` · in ${nameOf(c.parentId) ?? "parent"}`}</p>
                  </div>
                  <Link href={`/admin/products?category=${c.id}`} className="shrink-0 rounded-lg bg-white/5 px-2 py-1 text-[12px] font-semibold tabular-nums text-mist hover:text-bone">
                    {c.productCount} products
                  </Link>
                </div>
                {c.description && <p className="mt-2 line-clamp-2 text-[13px] text-mist">{c.description}</p>}
                <div className="mt-4 flex items-center justify-between border-t border-white/[0.05] pt-3">
                  <span className="font-mono text-[11px] text-smoke">Sort {c.sortOrder}</span>
                  <div className="flex gap-1">
                    <button onClick={() => open(c)} className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label={`Edit ${c.name}`}>
                      <Pencil className="size-4" />
                    </button>
                    <button
                      disabled={busy === c.id}
                      onClick={async () => {
                        if (
                          await confirm({
                            title: `Delete ${c.name}?`,
                            body: c.productCount ? `${c.productCount} products will become uncategorised (they are not deleted).` : "This can't be undone.",
                          })
                        )
                          run(c.id, () => adminMutate(`/api/admin/categories/${c.id}`, "DELETE", undefined, REVALIDATE), { success: "Category deleted" });
                      }}
                      className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-danger/10 hover:text-danger"
                      aria-label={`Delete ${c.name}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      ) : (
        <EmptyState icon={<FolderTree className="size-6" />} title="No categories yet" body="Create your first category to organise products." action={<Button size="sm" onClick={() => open("new")}>New category</Button>} />
      )}

      <Drawer
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "New category" : "Edit category"}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button size="sm" loading={busy === "save"} onClick={save}>
              Save category
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <Field label="Name" htmlFor="c-name">
            <input
              id="c-name"
              value={f.name}
              onChange={(e) => {
                const name = e.target.value;
                setF((s) => ({ ...s, name, slug: slugTouched ? s.slug : slugify(name) }));
              }}
              className={inputSm}
              autoFocus
            />
          </Field>
          <Field label="Slug" hint={`/shop?category=${f.slug || "…"}`} htmlFor="c-slug">
            <input id="c-slug" value={f.slug} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} className={cn(inputSm, "font-mono")} />
          </Field>
          <Field label="Description" htmlFor="c-desc">
            <textarea id="c-desc" rows={3} value={f.description} onChange={(e) => set("description", e.target.value)} className={cn(inputSm, "!h-auto py-2.5")} />
          </Field>
          <Field label="Image">
            <ImageUploader value={f.image} onChange={(v) => set("image", v)} />
          </Field>
          <Field label="Accent colour" hint="Used for the category's spotlight glow on the storefront.">
            <ColorPicker value={f.accent} onChange={(v) => set("accent", v)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Parent category" htmlFor="c-parent">
              <select id="c-parent" value={f.parentId} onChange={(e) => set("parentId", e.target.value)} className={inputSm}>
                <option value="">None (top level)</option>
                {categories
                  .filter((c) => editing === "new" || c.id !== (editing as Category | null)?.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Sort order" htmlFor="c-sort">
              <input id="c-sort" type="number" value={f.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value) || 0)} className={inputSm} />
            </Field>
          </div>
          <div className="space-y-4 rounded-2xl border border-white/[0.06] bg-graphite/50 p-4">
            <Toggle checked={f.isActive} onChange={(v) => set("isActive", v)} label="Active" description="Shown in the shop navigation and filters" />
            <Toggle checked={f.featured} onChange={(v) => set("featured", v)} label="Featured" description="Highlighted on the homepage" />
          </div>
        </div>
      </Drawer>
      {dialog}
    </div>
  );
}
