"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bold, Heading2, Italic, Link2, List, ListOrdered, Table } from "lucide-react";
import { cn } from "@/lib/utils";
import { Segmented } from "./controls";

/** Markdown textarea with a toolbar and live preview (split on wide screens, tabs on small). */
export function MarkdownEditor({
  value,
  onChange,
  rows = 14,
  placeholder = "Write in Markdown…",
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  id?: string;
}) {
  const [mode, setMode] = useState<"write" | "preview" | "split">("split");
  const [el, setEl] = useState<HTMLTextAreaElement | null>(null);

  const wrap = (before: string, after = before, fallback = "text") => {
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const sel = value.slice(s, e) || fallback;
    const next = value.slice(0, s) + before + sel + after + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + sel.length);
    });
  };
  const line = (prefix: string) => {
    if (!el) return;
    const s = el.selectionStart;
    const start = value.lastIndexOf("\n", s - 1) + 1;
    onChange(value.slice(0, start) + prefix + value.slice(start));
    requestAnimationFrame(() => el.focus());
  };
  const tools = [
    { icon: Heading2, label: "Heading", fn: () => line("## ") },
    { icon: Bold, label: "Bold", fn: () => wrap("**") },
    { icon: Italic, label: "Italic", fn: () => wrap("_") },
    { icon: List, label: "Bullet list", fn: () => line("- ") },
    { icon: ListOrdered, label: "Numbered list", fn: () => line("1. ") },
    { icon: Link2, label: "Link", fn: () => wrap("[", "](https://)", "link text") },
    { icon: Table, label: "Table", fn: () => wrap("\n| Column | Value |\n| --- | --- |\n| ", " | |\n", "Row") },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-coal focus-within:border-flame/60">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-2 py-1.5">
        <div className="flex items-center">
          {tools.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={t.fn}
              title={t.label}
              aria-label={t.label}
              disabled={mode === "preview"}
              className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone disabled:opacity-30"
            >
              <t.icon className="size-4" />
            </button>
          ))}
        </div>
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
      </div>
      <div className={cn("grid", mode === "split" && "lg:grid-cols-2")}>
        {mode !== "preview" && (
          <textarea
            id={id}
            ref={setEl}
            rows={rows}
            value={value}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={cn(
              "block w-full resize-y bg-transparent px-4 py-3 font-mono text-[13px] leading-relaxed text-bone outline-none placeholder:text-smoke/60",
              mode === "split" && "lg:border-r lg:border-white/[0.06]",
            )}
          />
        )}
        {mode !== "write" && (
          <div className={cn("prose-sn max-h-[560px] overflow-y-auto px-5 py-3", mode === "split" && "hidden border-t border-white/[0.06] lg:block lg:border-t-0")}>
            {value.trim() ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown>
            ) : (
              <p className="text-smoke">Nothing to preview yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
