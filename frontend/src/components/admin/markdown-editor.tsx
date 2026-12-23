"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Table,
  Undo2,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import { uploadImage } from "@/app/actions/admin";
import { hasRichStructure, htmlToMarkdown, tidyMarkdown } from "@/lib/markdown-tools";
import { cn } from "@/lib/utils";
import { Segmented } from "./controls";

type Sel = { start: number; end: number };
type ToolId = "undo" | "redo" | "h2" | "h3" | "bold" | "italic" | "strike" | "ul" | "ol" | "task" | "quote" | "link" | "image" | "table" | "hr" | "code" | "tidy";
type Tool = { id: ToolId; icon: LucideIcon; label: string; keys?: string } | "|";

const TOOLS: Tool[] = [
  { id: "undo", icon: Undo2, label: "Undo", keys: "Ctrl+Z" },
  { id: "redo", icon: Redo2, label: "Redo", keys: "Ctrl+Y" },
  "|",
  { id: "h2", icon: Heading2, label: "Section heading" },
  { id: "h3", icon: Heading3, label: "Sub-heading" },
  { id: "bold", icon: Bold, label: "Bold", keys: "Ctrl+B" },
  { id: "italic", icon: Italic, label: "Italic", keys: "Ctrl+I" },
  { id: "strike", icon: Strikethrough, label: "Strikethrough" },
  "|",
  { id: "ul", icon: List, label: "Bullet list" },
  { id: "ol", icon: ListOrdered, label: "Numbered list" },
  { id: "task", icon: ListChecks, label: "Checklist" },
  { id: "quote", icon: Quote, label: "Quote" },
  "|",
  { id: "link", icon: Link2, label: "Link", keys: "Ctrl+K" },
  { id: "image", icon: ImagePlus, label: "Upload image" },
  { id: "table", icon: Table, label: "Table" },
  { id: "hr", icon: Minus, label: "Divider" },
  { id: "code", icon: Code, label: "Inline code" },
  "|",
  { id: "tidy", icon: WandSparkles, label: "Clean up formatting" },
];

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const DOC_RE = /\.(docx|pdf|md|markdown|txt)$/i;
const words = (s: string) => (s.match(/\w+/g) ?? []).length;

/**
 * Markdown editor with a formatting toolbar, live preview, undo/redo, keyboard shortcuts, image upload
 * (button, paste or drop) and paste-from-Word/Google Docs that keeps headings, lists, links and tables.
 */
export function MarkdownEditor({
  value,
  onChange,
  rows = 14,
  placeholder = "Write in Markdown…",
  id,
  previewClassName = "prose-sn",
  onImportFile,
  toolbarEnd,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  id?: string;
  /** Style the preview like the page it will appear on (e.g. "prose-article" for the journal). */
  previewClassName?: string;
  /** Called when a Word/PDF/Markdown file is dropped on the editor. */
  onImportFile?: (file: File) => void;
  toolbarEnd?: React.ReactNode;
}) {
  const [mode, setMode] = useState<"write" | "preview" | "split">("split");
  const [full, setFull] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [dragging, setDragging] = useState(false);
  const el = useRef<HTMLTextAreaElement | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // ── undo / redo (the browser's own history is lost whenever text is changed from code) ──
  const past = useRef<string[]>([]);
  const future = useRef<string[]>([]);
  const lastPush = useRef(0);
  const [hist, setHist] = useState({ undo: 0, redo: 0 });
  const syncHist = useCallback(() => setHist({ undo: past.current.length, redo: future.current.length }), []);
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  const record = useCallback((prev: string, force: boolean) => {
    const now = Date.now();
    if (force || now - lastPush.current > 800) {
      past.current.push(prev);
      if (past.current.length > 200) past.current.shift();
      lastPush.current = force ? 0 : now;
    }
    future.current = [];
    syncHist();
  }, [syncHist]);

  /** Apply a change made by a tool: one undo step, then restore the cursor/selection. */
  const commit = useCallback(
    (next: string, sel?: Sel) => {
      record(latest.current, true);
      latest.current = next;
      onChange(next);
      requestAnimationFrame(() => {
        const t = el.current;
        if (!t) return;
        t.focus();
        if (sel) t.setSelectionRange(sel.start, sel.end);
      });
    },
    [onChange, record],
  );

  const undo = () => {
    const prev = past.current.pop();
    if (prev === undefined) return;
    future.current.push(latest.current);
    latest.current = prev;
    onChange(prev);
    syncHist();
  };
  const redo = () => {
    const next = future.current.pop();
    if (next === undefined) return;
    past.current.push(latest.current);
    latest.current = next;
    onChange(next);
    syncHist();
  };

  const selection = (): Sel => ({ start: el.current?.selectionStart ?? value.length, end: el.current?.selectionEnd ?? value.length });

  // ── formatting helpers ──
  const wrap = (before: string, after = before, fallback = "text") => {
    const { start, end } = selection();
    const sel = value.slice(start, end);
    // toggle off when the selection is already wrapped
    if (sel && value.slice(start - before.length, start) === before && value.slice(end, end + after.length) === after) {
      const next = value.slice(0, start - before.length) + sel + value.slice(end + after.length);
      return commit(next, { start: start - before.length, end: end - before.length });
    }
    const text = sel || fallback;
    commit(value.slice(0, start) + before + text + after + value.slice(end), { start: start + before.length, end: start + before.length + text.length });
  };

  /** Prefix every selected line (toggles off when all of them already have it). */
  const lines = (prefix: string | ((i: number) => string), pattern: RegExp) => {
    const { start, end } = selection();
    const from = value.lastIndexOf("\n", start - 1) + 1;
    const toIdx = value.indexOf("\n", end);
    const to = toIdx === -1 ? value.length : toIdx;
    const block = value.slice(from, to).split("\n");
    const all = block.every((l) => pattern.test(l));
    const out = block.map((l, i) => {
      const bare = l.replace(/^(#{1,6} |> |- \[[ x]\] |- |\d+\. )/, "");
      return all ? bare : (typeof prefix === "function" ? prefix(i) : prefix) + bare;
    });
    const joined = out.join("\n");
    commit(value.slice(0, from) + joined + value.slice(to), { start: from, end: from + joined.length });
  };

  const insertBlock = (md: string, selectFrom?: number, selectLen?: number) => {
    const { start, end } = selection();
    const before = value.slice(0, start);
    const pad = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
    const text = pad + md + "\n\n";
    const next = before + text + value.slice(end).replace(/^\n+/, "");
    const caret = start + pad.length + (selectFrom ?? md.length);
    commit(next, { start: caret, end: caret + (selectLen ?? 0) });
  };

  const insertAt = (md: string, at: Sel) => {
    const next = value.slice(0, at.start) + md + value.slice(at.end);
    commit(next, { start: at.start + md.length, end: at.start + md.length });
  };

  const link = () => {
    const { start, end } = selection();
    const sel = value.slice(start, end);
    if (/^https?:\/\/\S+$/.test(sel)) return wrap("[", `](${sel})`, "link text");
    const url = window.prompt("Link address (URL)", "https://");
    if (!url || url === "https://") return;
    const text = sel || "link text";
    const md = `[${text}](${url})`;
    commit(value.slice(0, start) + md + value.slice(end), sel ? { start: start + md.length, end: start + md.length } : { start: start + 1, end: start + 1 + text.length });
  };

  // ── images ──
  const uploadFiles = async (files: File[], at: Sel) => {
    const images = files.filter((f) => IMAGE_TYPES.includes(f.type));
    if (!images.length) return toast.error("Use a JPG, PNG, WEBP or AVIF image");
    setUploading((n) => n + images.length);
    const parts: string[] = [];
    for (const file of images) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is larger than 5 MB`);
        continue;
      }
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadImage(fd);
      if (res.ok) parts.push(`![${file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ")}](${res.data.url})`);
      else toast.error(res.error);
    }
    setUploading((n) => Math.max(0, n - images.length));
    if (parts.length) {
      const v = latest.current;
      const pad = at.start > 0 && v[at.start - 1] !== "\n" ? "\n\n" : "";
      const md = pad + parts.join("\n\n") + "\n\n";
      const next = v.slice(0, at.start) + md + v.slice(at.end);
      commit(next, { start: at.start + md.length, end: at.start + md.length });
      toast.success(parts.length === 1 ? "Image added" : `${parts.length} images added`);
    }
  };

  const tidy = () => {
    const next = tidyMarkdown(value);
    if (next === value.trim()) return toast.message("Formatting already looks tidy");
    commit(next + "\n");
    toast.success("Formatting cleaned up");
  };

  const run = (id: ToolId) => {
    switch (id) {
      case "undo": return undo();
      case "redo": return redo();
      case "h2": return lines("## ", /^## /);
      case "h3": return lines("### ", /^### /);
      case "bold": return wrap("**");
      case "italic": return wrap("_");
      case "strike": return wrap("~~");
      case "ul": return lines("- ", /^- (?!\[)/);
      case "ol": return lines((i) => `${i + 1}. `, /^\d+\. /);
      case "task": return lines("- [ ] ", /^- \[[ x]\] /);
      case "quote": return lines("> ", /^> /);
      case "link": return link();
      case "image": return fileInput.current?.click();
      case "table": return insertBlock("| Heading | Heading |\n| --- | --- |\n| Cell | Cell |\n| Cell | Cell |", 2, 7);
      case "hr": return insertBlock("---");
      case "code": return wrap("`", "`", "code");
      case "tidy": return tidy();
    }
  };

  // ── keyboard ──
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && k === "z") {
      e.preventDefault();
      return e.shiftKey ? redo() : undo();
    }
    if (mod && k === "y") return (e.preventDefault(), redo());
    if (mod && k === "b") return (e.preventDefault(), wrap("**"));
    if (mod && k === "i") return (e.preventDefault(), wrap("_"));
    if (mod && k === "k") return (e.preventDefault(), link());
    if (e.key === "Escape" && full) return setFull(false);
    // Enter inside a list continues it; Enter on an empty item ends the list
    if (e.key === "Enter" && !e.shiftKey && !mod) {
      const { start, end } = selection();
      if (start !== end) return;
      const from = value.lastIndexOf("\n", start - 1) + 1;
      const current = value.slice(from, start);
      const m = current.match(/^(\s*)(- \[[ x]\] |- |\d+\. |> )(.*)$/);
      if (!m) return;
      e.preventDefault();
      if (!m[3].trim()) {
        commit(value.slice(0, from) + value.slice(start), { start: from, end: from });
        return;
      }
      const marker = /^\d+\. $/.test(m[2]) ? `${parseInt(m[2], 10) + 1}. ` : m[2].replace("[x]", "[ ]");
      insertAt(`\n${m[1]}${marker}`, { start, end });
    }
    // Tab indents list items instead of leaving the field
    if (e.key === "Tab" && !mod) {
      const { start } = selection();
      const from = value.lastIndexOf("\n", start - 1) + 1;
      if (!/^\s*(- |\d+\. )/.test(value.slice(from))) return;
      e.preventDefault();
      if (e.shiftKey) {
        if (!value.slice(from).startsWith("  ")) return;
        commit(value.slice(0, from) + value.slice(from + 2), { start: Math.max(from, start - 2), end: Math.max(from, start - 2) });
      } else commit(value.slice(0, from) + "  " + value.slice(from), { start: start + 2, end: start + 2 });
    }
  };

  // ── paste: images upload, formatted text from Word/Google Docs keeps its structure ──
  const onPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData.files);
    if (files.some((f) => IMAGE_TYPES.includes(f.type))) {
      e.preventDefault();
      return void uploadFiles(files, selection());
    }
    const html = e.clipboardData.getData("text/html");
    if (html && hasRichStructure(html)) {
      const md = htmlToMarkdown(html);
      if (!md) return;
      e.preventDefault();
      insertAt(md, selection());
      toast.success("Pasted with formatting", { description: "Headings, lists, links and tables were kept." });
    }
  };

  // ── drag & drop ──
  const onDrop = (e: React.DragEvent) => {
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (!files.length) return;
    e.preventDefault();
    const doc = files.find((f) => DOC_RE.test(f.name));
    if (doc && onImportFile) return onImportFile(doc);
    if (doc) return toast.error("Drop images here, or use Import on the article form for documents");
    void uploadFiles(files, selection());
  };

  useEffect(() => {
    if (!full) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [full]);

  const count = words(value);

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden border border-white/10 bg-coal focus-within:border-flame/60",
        full ? "fixed inset-0 z-[60] rounded-none" : "relative rounded-2xl",
      )}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-2 py-1.5">
        <div className="flex flex-wrap items-center">
          {TOOLS.map((t, i) =>
            t === "|" ? (
              <span key={`sep-${i}`} className="mx-1 h-5 w-px bg-white/10" aria-hidden />
            ) : (
              <button
                key={t.label}
                type="button"
                onMouseDown={(e) => e.preventDefault()} // keep the textarea selection
                onClick={() => run(t.id)}
                title={t.keys ? `${t.label} (${t.keys})` : t.label}
                aria-label={t.label}
                disabled={mode === "preview" || (t.id === "undo" && !hist.undo) || (t.id === "redo" && !hist.redo)}
                className="grid size-8 place-items-center rounded-lg text-smoke transition-colors hover:bg-white/5 hover:text-bone disabled:opacity-30"
              >
                <t.icon className="size-4" />
              </button>
            ),
          )}
        </div>
        <div className="flex items-center gap-2">
          {toolbarEnd}
          <Segmented
            value={mode}
            onChange={setMode}
            className="!p-0.5"
            options={[
              { value: "write", label: "Write" },
              { value: "split", label: "Split" },
              { value: "preview", label: "Preview" },
            ]}
          />
          <button
            type="button"
            onClick={() => setFull((v) => !v)}
            title={full ? "Exit full screen (Esc)" : "Full screen"}
            aria-label={full ? "Exit full screen" : "Full screen"}
            className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone"
          >
            {full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        </div>
      </div>

      <div className={cn("grid min-h-0", mode === "split" && "lg:grid-cols-2", full && "flex-1")}>
        {mode !== "preview" && (
          <textarea
            id={id}
            ref={el}
            rows={rows}
            value={value}
            placeholder={placeholder}
            onChange={(e) => {
              record(latest.current, false);
              latest.current = e.target.value;
              onChange(e.target.value);
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            spellCheck
            className={cn(
              "block w-full resize-y bg-transparent px-4 py-3 font-mono text-[13px] leading-relaxed text-bone outline-none placeholder:text-smoke/60",
              mode === "split" && "lg:border-r lg:border-white/[0.06]",
              full && "h-full resize-none",
            )}
          />
        )}
        {mode !== "write" && (
          <div
            className={cn(
              previewClassName,
              "overflow-y-auto px-5 py-4",
              full ? "h-full" : "max-h-[640px]",
              mode === "split" && "hidden border-t border-white/[0.06] lg:block lg:border-t-0",
            )}
          >
            {value.trim() ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown> : <p className="text-smoke">Nothing to preview yet.</p>}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-white/[0.06] px-4 py-2 text-[11.5px] text-smoke">
        <span>
          {count.toLocaleString()} words · {value.length.toLocaleString()} characters · {Math.max(1, Math.round(count / 220))} min read
        </span>
        <span className="flex items-center gap-1.5">
          {uploading > 0 ? (
            <>
              <Loader2 className="size-3.5 animate-spin text-flame" /> Uploading {uploading} image{uploading > 1 ? "s" : ""}…
            </>
          ) : (
            "Paste from Word or Google Docs keeps formatting · paste or drop images to upload"
          )}
        </span>
      </div>

      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-night/80 backdrop-blur-sm">
          <div className="rounded-2xl border-2 border-dashed border-flame/70 px-8 py-6 text-center">
            <ImagePlus className="mx-auto size-7 text-flame" />
            <p className="mt-2 font-semibold text-bone">Drop to add</p>
            <p className="text-[12.5px] text-mist">{onImportFile ? "Images are uploaded · Word, PDF or Markdown files are imported" : "Images are uploaded and inserted"}</p>
          </div>
        </div>
      )}

      <input
        ref={fileInput}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length) void uploadFiles(files, selection());
        }}
      />
    </div>
  );
}
