"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, ExternalLink, FileText, FileUp, Loader2, Save, Search, Trash2, X } from "lucide-react";
import { adminMutate, importBlogDocument, type BlogImport } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/misc";
import { fromLocalInput, toLocalInput } from "@/lib/admin";
import type { BlogPost } from "@/lib/types";
import { cn, formatDateTime, slugify } from "@/lib/utils";
import { Field, ImageUploader, inputSm, Modal, TagInput, Toggle, useConfirm } from "./controls";
import { MarkdownEditor } from "./markdown-editor";
import { AdminThumb } from "./thumb";
import { Panel } from "./ui";
import { useMutation } from "./use-mutation";

export type ProductOption = { slug: string; name: string; image: string | null };

type Form = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string | null;
  author: string;
  category: string;
  tags: string[];
  productSlugs: string[];
  featured: boolean;
  isPublished: boolean;
  publishedAt: string; // datetime-local value
  metaTitle: string;
  metaDescription: string;
};

const PRESET_CATEGORIES = ["Performance", "Nutrition", "Men's Health", "Women's Health", "Sleep & Recovery", "Offers"];

const toForm = (p?: BlogPost): Form => ({
  title: p?.title ?? "",
  slug: p?.slug ?? "",
  excerpt: p?.excerpt ?? "",
  content: p?.content ?? "",
  coverImage: p?.coverImage ?? null,
  author: p?.author ?? "Supremo Nutrition Team",
  category: p?.category ?? "",
  tags: p?.tags ?? [],
  productSlugs: p?.productSlugs ?? [],
  featured: p?.featured ?? false,
  isPublished: p?.isPublished ?? false,
  publishedAt: toLocalInput(p?.publishedAt),
  metaTitle: p?.metaTitle ?? "",
  metaDescription: p?.metaDescription ?? "",
});

const words = (s: string) => (s.match(/\w+/g) ?? []).length;
const IMPORT_RE = /\.(docx|pdf|md|markdown|txt)$/i;
type Imported = BlogImport & { fileName: string };

export function BlogForm({ post, products, categories }: { post?: BlogPost; products: ProductOption[]; categories: string[] }) {
  const router = useRouter();
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const [f, setF] = useState<Form>(() => toForm(post));
  const [slugTouched, setSlugTouched] = useState(!!post);
  const [productQuery, setProductQuery] = useState("");
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));
  const dirty = JSON.stringify(toForm(post)) !== JSON.stringify(f);

  const allCategories = useMemo(() => [...new Set([...PRESET_CATEGORIES, ...categories])], [categories]);
  const bySlug = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products]);
  const matches = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return [];
    return products.filter((p) => !f.productSlugs.includes(p.slug) && p.name.toLowerCase().includes(q)).slice(0, 6);
  }, [productQuery, products, f.productSlugs]);

  // ── import from Word / PDF / Markdown ──
  const docInput = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState<string | null>(null);
  const [pending, setPending] = useState<Imported | null>(null);
  const [summary, setSummary] = useState<Imported | null>(null);

  const applyImport = (d: Imported, how: "replace" | "append") => {
    setF((s) => {
      const replace = how === "replace";
      const title = replace || !s.title.trim() ? d.title : s.title;
      return {
        ...s,
        title,
        slug: slugTouched ? s.slug : slugify(title).slice(0, 160),
        excerpt: (replace || !s.excerpt.trim()) && d.excerpt ? d.excerpt.slice(0, 500) : s.excerpt,
        content: replace || !s.content.trim() ? d.content : `${s.content.trimEnd()}\n\n${d.content}`,
        coverImage: d.coverImage && (replace || !s.coverImage) ? d.coverImage : s.coverImage,
      };
    });
    setPending(null);
    setSummary(d);
    toast.success(how === "append" ? "Document added to the end of the article" : "Document imported", { description: "Review it, then save as a draft or publish." });
  };

  const importFile = async (file: File) => {
    if (!IMPORT_RE.test(file.name)) {
      toast.error(/\.doc$/i.test(file.name) ? "Old .doc files aren't supported — open it in Word and save as .docx" : "Choose a Word (.docx), PDF, Markdown or text file");
      return;
    }
    if (file.size > 25 * 1024 * 1024) return void toast.error("The file must be 25 MB or smaller");
    setImporting(file.name);
    const fd = new FormData();
    fd.append("file", file);
    const res = await importBlogDocument(fd);
    setImporting(null);
    if (!res.ok) return void toast.error(res.error);
    const d = { ...res.data, fileName: file.name };
    if (f.content.trim()) setPending(d);
    else applyImport(d, "replace");
  };

  const minutes = Math.max(1, Math.round(words(f.content) / 220));
  const scheduled = f.isPublished && f.publishedAt && new Date(f.publishedAt) > new Date();

  const save = (publish?: boolean) => {
    if (f.title.trim().length < 3) return toast.error("Add a title");
    if (f.slug.length < 2) return toast.error("Add a URL slug");
    if (f.content.trim().length < 20) return toast.error("Write the article content first");
    const isPublished = publish ?? f.isPublished;
    const body = {
      title: f.title.trim(),
      slug: f.slug,
      excerpt: f.excerpt.trim() || null,
      content: f.content,
      coverImage: f.coverImage,
      author: f.author.trim() || "Supremo Nutrition Team",
      category: f.category.trim() || null,
      tags: f.tags,
      productSlugs: f.productSlugs,
      featured: f.featured,
      isPublished,
      publishedAt: fromLocalInput(f.publishedAt),
      metaTitle: f.metaTitle.trim() || null,
      metaDescription: f.metaDescription.trim() || null,
    };
    const revalidate = ["/admin/blog", "/blog", `/blog/${f.slug}`, "/", ...(post && post.slug !== f.slug ? [`/blog/${post.slug}`] : [])];
    run(
      "save",
      () => (post ? adminMutate<BlogPost>(`/api/admin/blog/${post.id}`, "PUT", body, revalidate) : adminMutate<BlogPost>("/api/admin/blog", "POST", body, revalidate)),
      {
        success: isPublished ? (post?.isPublished ? "Article updated" : "Article published") : "Draft saved",
        onSuccess: (saved) => {
          setF(toForm(saved));
          if (!post) router.replace(`/admin/blog/${saved.id}`);
        },
      },
    );
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        <Panel>
          <div className="space-y-4">
            <Field label="Title" htmlFor="bp-title" aside={`${f.title.length}/220`}>
              <input
                id="bp-title"
                value={f.title}
                maxLength={220}
                placeholder="A headline that makes people want to read"
                onChange={(e) => {
                  const title = e.target.value;
                  setF((s) => ({ ...s, title, slug: slugTouched ? s.slug : slugify(title).slice(0, 160) }));
                }}
                className={cn(inputSm, "!h-12 !text-base font-semibold")}
              />
            </Field>
            <Field label="URL slug" hint={`/blog/${f.slug || "…"}`} htmlFor="bp-slug">
              <input id="bp-slug" value={f.slug} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value).slice(0, 160)); }} className={cn(inputSm, "font-mono")} />
            </Field>
            <Field label="Excerpt" hint="Shown on cards and under the headline" aside={`${f.excerpt.length}/500`} htmlFor="bp-excerpt">
              <textarea id="bp-excerpt" rows={3} maxLength={500} value={f.excerpt} onChange={(e) => set("excerpt", e.target.value)} className={cn(inputSm, "!h-auto py-2.5")} />
            </Field>
          </div>
        </Panel>

        <Panel title="Article" description={`${words(f.content).toLocaleString()} words · about ${minutes} min read. Write here, paste from Word or Google Docs, or import a document.`}>
          <div className="space-y-4">
            <ImportBar busy={importing} onBrowse={() => docInput.current?.click()} onFile={importFile} />
            {summary && <ImportSummary d={summary} onClose={() => setSummary(null)} />}
            <MarkdownEditor
              id="bp-content"
              value={f.content}
              onChange={(v) => set("content", v)}
              rows={28}
              placeholder="Start writing, paste from Word or Google Docs, or drop a .docx / .pdf file here…"
              previewClassName="prose-article"
              onImportFile={importFile}
            />
          </div>
          <input
            ref={docInput}
            type="file"
            hidden
            accept=".docx,.pdf,.md,.markdown,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/markdown,text/plain"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void importFile(file);
            }}
          />
          <Modal
            open={!!pending}
            onClose={() => setPending(null)}
            title="This article already has text"
            description={pending ? `Import “${pending.fileName}” (${pending.words.toLocaleString()} words) by replacing the current article, or add it to the end?` : undefined}
            footer={
              <>
                <Button variant="ghost" size="sm" onClick={() => setPending(null)}>Cancel</Button>
                <Button variant="outline" size="sm" onClick={() => pending && applyImport(pending, "append")}>Add to end</Button>
                <Button size="sm" onClick={() => pending && applyImport(pending, "replace")} autoFocus>Replace</Button>
              </>
            }
          />
        </Panel>

        <Panel title="Search engine listing" description="Leave blank to use the title and excerpt.">
          <div className="space-y-4">
            <Field label="SEO title" aside={`${f.metaTitle.length}/200`} htmlFor="bp-mt">
              <input id="bp-mt" maxLength={200} value={f.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} placeholder={f.title} className={inputSm} />
            </Field>
            <Field label="Meta description" aside={`${f.metaDescription.length}/300`} htmlFor="bp-md">
              <textarea id="bp-md" rows={2} maxLength={300} value={f.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} placeholder={f.excerpt} className={cn(inputSm, "!h-auto py-2.5")} />
            </Field>
            <div className="rounded-xl border border-white/[0.06] bg-night/60 p-4">
              <p className="truncate text-[13px] text-cyan">supremonutrition.com/blog/{f.slug || "…"}</p>
              <p className="mt-1 truncate text-[15px] font-semibold text-[#8ab4f8]">{f.metaTitle || f.title || "Article title"}</p>
              <p className="mt-1 line-clamp-2 text-[12.5px] text-mist">{f.metaDescription || f.excerpt || "Your excerpt will appear here."}</p>
            </div>
          </div>
        </Panel>
      </div>

      <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
        <Panel>
          <div className="flex flex-wrap items-center gap-2">
            {scheduled ? <StatusBadge status="PENDING" label="Scheduled" /> : <StatusBadge status={f.isPublished ? "DELIVERED" : "VOID"} label={f.isPublished ? "Published" : "Draft"} />}
            {dirty && <span className="text-[12px] font-semibold text-warning">Unsaved changes</span>}
          </div>
          {post && <p className="mt-2 text-[12px] text-smoke">Last saved {formatDateTime(post.updatedAt)}</p>}
          <div className="mt-4 space-y-4">
            <Toggle checked={f.isPublished} onChange={(v) => set("isPublished", v)} label="Published" description="Visible on the journal" />
            <Field label="Publish date" hint="A future date schedules the article" htmlFor="bp-date">
              <input id="bp-date" type="datetime-local" value={f.publishedAt} onChange={(e) => set("publishedAt", e.target.value)} className={inputSm} />
            </Field>
            <Toggle checked={f.featured} onChange={(v) => set("featured", v)} label="Featured" description="Highlighted on the homepage" />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {!post?.isPublished && (
              <Button size="sm" variant="outline" onClick={() => save(false)} loading={busy === "save"} disabled={!dirty && !!post}>
                <Save className="size-3.5" /> Save draft
              </Button>
            )}
            <Button size="sm" className="flex-1" onClick={() => save(post?.isPublished ? undefined : true)} loading={busy === "save"} disabled={!!post?.isPublished && !dirty}>
              {post?.isPublished ? "Update" : "Publish"}
            </Button>
          </div>
          {post && (
            <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-4">
              {post.isPublished ? (
                <Link href={`/blog/${post.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-mist hover:text-bone">
                  View on site <ExternalLink className="size-3.5" />
                </Link>
              ) : <span />}
              <button
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-danger/80 hover:text-danger"
                onClick={async () => {
                  if (await confirm({ title: "Delete this article?", body: "It will be removed from the site permanently.", confirmLabel: "Delete" }))
                    run("del", () => adminMutate(`/api/admin/blog/${post.id}`, "DELETE", undefined, ["/admin/blog", "/blog", `/blog/${post.slug}`, "/"]), {
                      success: "Article deleted",
                      refresh: false,
                      onSuccess: () => router.push("/admin/blog"),
                    });
                }}
              >
                <Trash2 className="size-3.5" /> Delete
              </button>
            </div>
          )}
        </Panel>

        <Panel title="Cover image" description="Landscape, at least 1600 × 800.">
          <ImageUploader value={f.coverImage} onChange={(v) => set("coverImage", v)} aspect="aspect-[2/1]" />
        </Panel>

        <Panel title="Organisation">
          <div className="space-y-4">
            <Field label="Category" htmlFor="bp-cat">
              <input id="bp-cat" list="bp-cats" value={f.category} onChange={(e) => set("category", e.target.value)} className={inputSm} placeholder="e.g. Performance" />
              <datalist id="bp-cats">{allCategories.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
            <Field label="Tags">
              <TagInput value={f.tags} onChange={(v) => set("tags", v)} placeholder="Add a tag and press Enter" />
            </Field>
            <Field label="Author" htmlFor="bp-author">
              <input id="bp-author" value={f.author} onChange={(e) => set("author", e.target.value)} className={inputSm} />
            </Field>
          </div>
        </Panel>

        <Panel title="Shop the article" description="Up to 8 products shown beside the article.">
          {f.productSlugs.length > 0 && (
            <ul className="mb-3 space-y-2">
              {f.productSlugs.map((s) => {
                const p = bySlug.get(s);
                return (
                  <li key={s} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-night/50 p-2">
                    <AdminThumb src={p?.image} alt={p?.name ?? s} size={36} />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{p?.name ?? <span className="text-warning">{s} (not found)</span>}</span>
                    <button onClick={() => set("productSlugs", f.productSlugs.filter((x) => x !== s))} className="grid size-7 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label="Remove product">
                      <X className="size-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {f.productSlugs.length < 8 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-smoke" />
              <input value={productQuery} onChange={(e) => setProductQuery(e.target.value)} placeholder="Search products to add…" aria-label="Search products" className={cn(inputSm, "pl-9")} />
              {matches.length > 0 && (
                <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-white/10 bg-coal shadow-2xl">
                  {matches.map((p) => (
                    <li key={p.slug}>
                      <button
                        onClick={() => { set("productSlugs", [...f.productSlugs, p.slug]); setProductQuery(""); }}
                        className="flex w-full items-center gap-3 px-3 py-2 text-left text-[13px] hover:bg-white/5"
                      >
                        <AdminThumb src={p.image} alt={p.name} size={30} />
                        <span className="truncate">{p.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Panel>
      </aside>
      {dialog}
    </div>
  );
}

/** Drop zone / button for importing a document into the article. */
function ImportBar({ busy, onBrowse, onFile }: { busy: string | null; onBrowse: () => void; onFile: (f: File) => void }) {
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const file = e.dataTransfer.files[0];
        if (file) onFile(file);
      }}
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-dashed p-4 transition-colors sm:flex-row sm:items-center",
        over ? "border-flame bg-flame/10" : "border-white/15 bg-night/40",
      )}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-flame/15 text-flame">
        {busy ? <Loader2 className="size-5 animate-spin" /> : <FileUp className="size-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-bone">{busy ? `Importing ${busy}…` : "Import from Word or PDF"}</p>
        <p className="text-[12.5px] text-mist">
          {busy
            ? "Reading headings, lists, tables and images. Large PDFs can take a few seconds."
            : "Drop a .docx, .pdf, .md or .txt file. Headings, lists, tables, links and images are kept, and the title, excerpt and cover are filled in."}
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={onBrowse} disabled={!!busy} className="shrink-0">
        <FileText className="size-3.5" /> Choose file
      </Button>
    </div>
  );
}

function ImportSummary({ d, onClose }: { d: Imported; onClose: () => void }) {
  const facts = [
    `${d.words.toLocaleString()} words`,
    d.images ? `${d.images} image${d.images > 1 ? "s" : ""}` : null,
    d.tables ? `${d.tables} table${d.tables > 1 ? "s" : ""}` : null,
    d.coverImage ? "cover set" : null,
  ].filter(Boolean);
  return (
    <div className={cn("relative rounded-2xl border p-4 pr-10", d.warnings.length ? "border-warning/30 bg-warning/[0.06]" : "border-success/30 bg-success/[0.06]")}>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="absolute right-3 top-3 grid size-7 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone">
        <X className="size-4" />
      </button>
      <p className="flex items-center gap-2 font-semibold text-bone">
        <CheckCircle2 className="size-4 text-success" /> Imported “{d.fileName}”
      </p>
      <p className="mt-1 text-[12.5px] text-mist">
        {d.source} · {facts.join(" · ")}. Check the preview, then save as a draft or publish.
      </p>
      {d.warnings.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {d.warnings.map((w) => (
            <li key={w} className="flex gap-2 text-[12.5px] text-warning">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {w}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
