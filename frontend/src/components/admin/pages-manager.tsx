"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ExternalLink, FileText, Plus, Save, Trash2 } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/misc";
import type { ContentPage } from "@/lib/types";
import { cn, formatDateTime, slugify } from "@/lib/utils";
import { Field, inputSm, Toggle, useConfirm } from "./controls";
import { MarkdownEditor } from "./markdown-editor";
import { PageHeader } from "./ui";
import { useMutation } from "./use-mutation";

type Form = { slug: string; title: string; content: string; metaDescription: string; isPublished: boolean };
const blank: Form = { slug: "", title: "", content: "", metaDescription: "", isPublished: false };
const toForm = (p: ContentPage): Form => ({ slug: p.slug, title: p.title, content: p.content, metaDescription: p.metaDescription ?? "", isPublished: p.isPublished });

export function PagesManager({ pages }: { pages: ContentPage[] }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const [selected, setSelected] = useState<string | "new">(pages[0]?.id ?? "new");
  const current = pages.find((p) => p.id === selected);
  const [f, setF] = useState<Form>(current ? toForm(current) : blank);
  const [slugTouched, setSlugTouched] = useState(!!current);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));
  const dirty = current ? JSON.stringify(toForm(current)) !== JSON.stringify(f) : f.title !== "" || f.content !== "";

  const select = async (id: string | "new") => {
    if (dirty && !(await confirm({ title: "Discard changes?", body: "You have unsaved edits on this page.", confirmLabel: "Discard" }))) return;
    setSelected(id);
    const p = pages.find((x) => x.id === id);
    setF(p ? toForm(p) : blank);
    setSlugTouched(!!p);
  };

  const save = () => {
    if (f.title.trim().length < 2) return toast.error("Add a page title");
    if (f.slug.length < 2) return toast.error("Add a URL slug");
    const body = { ...f, title: f.title.trim(), metaDescription: f.metaDescription.trim() || null };
    const revalidate = ["/admin/pages", `/pages/${f.slug}`, ...(current && current.slug !== f.slug ? [`/pages/${current.slug}`] : [])];
    run("save", () => (current ? adminMutate<ContentPage>(`/api/admin/pages/${current.id}`, "PUT", body, revalidate) : adminMutate<ContentPage>("/api/admin/pages", "POST", body, revalidate)), {
      success: current ? "Page saved" : "Page created",
      onSuccess: (p) => setSelected(p.id),
    });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Content"
        title="Pages"
        description="About, policies and other content pages, written in Markdown."
        actions={
          <Button size="sm" onClick={() => select("new")}>
            <Plus className="size-4" /> New page
          </Button>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="self-start rounded-2xl border border-white/[0.06] bg-graphite/70 p-2 xl:sticky xl:top-24">
          <ul className="space-y-0.5">
            {selected === "new" && (
              <li className="rounded-xl bg-flame/10 px-3 py-2.5 text-[13.5px] font-semibold text-flame">{f.title || "Untitled page"}</li>
            )}
            {pages.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => select(p.id)}
                  className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors", selected === p.id ? "bg-white/[0.06]" : "hover:bg-white/[0.03]")}
                >
                  <FileText className={cn("size-4 shrink-0", selected === p.id ? "text-flame" : "text-smoke")} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{p.title}</span>
                    <span className="block truncate font-mono text-[11px] text-smoke">/pages/{p.slug}</span>
                  </span>
                  {!p.isPublished && <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-smoke">Draft</span>}
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <section className="min-w-0 space-y-5 rounded-2xl border border-white/[0.06] bg-graphite/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <StatusBadge status={f.isPublished ? "DELIVERED" : "VOID"} label={f.isPublished ? "Published" : "Draft"} />
              {current && <span className="text-[12px] text-smoke">Updated {formatDateTime(current.updatedAt)}</span>}
              {dirty && <span className="text-[12px] font-semibold text-warning">Unsaved changes</span>}
            </div>
            <div className="flex gap-2">
              {current?.isPublished && (
                <Link href={`/pages/${current.slug}`} target="_blank" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-4 text-[11px] font-bold uppercase tracking-[0.08em] hover:bg-white/5">
                  View <ExternalLink className="size-3.5" />
                </Link>
              )}
              {current && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={async () => {
                    if (await confirm({ title: `Delete “${current.title}”?`, body: "The page will be removed from the site. Links to it will 404." }))
                      run("del", () => adminMutate(`/api/admin/pages/${current.id}`, "DELETE", undefined, ["/admin/pages", `/pages/${current.slug}`]), {
                        success: "Page deleted",
                        onSuccess: () => {
                          const next = pages.find((p) => p.id !== current.id);
                          setSelected(next?.id ?? "new");
                          setF(next ? toForm(next) : blank);
                        },
                      });
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}
              <Button size="sm" onClick={save} loading={busy === "save"} disabled={!dirty}>
                <Save className="size-3.5" /> Save
              </Button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" htmlFor="pg-title">
              <input
                id="pg-title"
                value={f.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setF((s) => ({ ...s, title, slug: slugTouched ? s.slug : slugify(title) }));
                }}
                className={inputSm}
              />
            </Field>
            <Field label="Slug" hint={`/pages/${f.slug || "…"}`} htmlFor="pg-slug">
              <input id="pg-slug" value={f.slug} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} className={cn(inputSm, "font-mono")} />
            </Field>
          </div>
          <Field label="Content">
            <MarkdownEditor value={f.content} onChange={(v) => set("content", v)} rows={20} />
          </Field>
          <Field label="Meta description" aside={`${f.metaDescription.length}/300`} htmlFor="pg-meta">
            <textarea id="pg-meta" rows={2} maxLength={300} value={f.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} className={cn(inputSm, "!h-auto py-2.5")} />
          </Field>
          <Toggle checked={f.isPublished} onChange={(v) => set("isPublished", v)} label="Published" description="Visible to everyone at its URL" />
        </section>
      </div>
      {dialog}
    </div>
  );
}
