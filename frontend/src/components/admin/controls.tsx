"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  GripVertical,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { uploadImage } from "@/app/actions/admin";
import { useMounted } from "@/hooks/use-mounted";
import { Button } from "@/components/ui/button";
import { ACCENTS, fromPence, toPence } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { AdminThumb } from "./thumb";

/* ───────────── Field & inputs ───────────── */

export function Field({
  label,
  hint,
  error,
  children,
  className,
  htmlFor,
  aside,
}: {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
  htmlFor?: string;
  aside?: React.ReactNode;
}) {
  return (
    <div className={className}>
      {(label || aside) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label htmlFor={htmlFor} className="label">
              {label}
            </label>
          )}
          {aside && <span className="mb-1.5 text-[11.5px] text-smoke">{aside}</span>}
        </div>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-[12px] text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] text-smoke">{hint}</p>
      ) : null}
    </div>
  );
}

/** Compact input styling for dense admin forms. */
export const inputSm = "input !h-10 !rounded-xl !text-[13.5px]";

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
  size = "md",
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  const id = useId();
  const dims = size === "sm" ? { w: "w-9 h-5", knob: "size-4", on: 16 } : { w: "w-11 h-6", knob: "size-5", on: 20 };
  const sw = (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full border p-0.5 transition-colors duration-200 disabled:opacity-50",
        dims.w,
        checked ? "border-flame/60 bg-flame" : "border-white/10 bg-steel",
      )}
    >
      <motion.span
        className={cn("block rounded-full bg-bone shadow", dims.knob)}
        animate={{ x: checked ? dims.on - 2 : 0 }}
        transition={{ type: "spring", stiffness: 600, damping: 35 }}
      />
    </button>
  );
  if (!label) return sw;
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-[13.5px] font-semibold text-bone">{label}</span>
        {description && <span className="mt-0.5 block text-[12px] text-smoke">{description}</span>}
      </label>
      {sw}
    </div>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
  disabled,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label className={cn("inline-flex cursor-pointer select-none items-center gap-2.5 text-[13.5px] text-mist", disabled && "cursor-not-allowed opacity-50", className)}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 cursor-pointer rounded border-white/20 bg-coal accent-[var(--color-flame)]"
      />
      {label}
    </label>
  );
}

/** Money field: shows pounds, reports integer pence (or null when empty and `nullable`). */
export function MoneyInput({
  value,
  onChange,
  nullable,
  placeholder = "0.00",
  className,
  id,
  disabled,
}: {
  value: number | null;
  onChange: (pence: number | null) => void;
  nullable?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
  disabled?: boolean;
}) {
  const [text, setText] = useState(fromPence(value));
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    if (toPence(text) !== value) setText(fromPence(value));
  }
  return (
    <div className={cn("relative", className)}>
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13.5px] text-smoke">£</span>
      <input
        id={id}
        inputMode="decimal"
        disabled={disabled}
        value={text}
        placeholder={placeholder}
        onChange={(e) => {
          const t = e.target.value.replace(/[^0-9.]/g, "");
          setText(t);
          const p = toPence(t);
          onChange(p === null ? (nullable ? null : 0) : p);
        }}
        onBlur={() => {
          const p = toPence(text);
          setText(p === null ? "" : fromPence(p));
        }}
        className={cn(inputSm, "pl-7 tabular-nums")}
      />
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: React.ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("inline-flex rounded-xl border border-white/10 bg-coal p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "relative rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors",
            value === o.value ? "text-night" : "text-mist hover:text-bone",
          )}
        >
          {value === o.value && (
            <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-lg bg-bone" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ───────────── Overlays ───────────── */

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", h);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", h);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
}

function Portal({ children }: { children: React.ReactNode }) {
  const mounted = useMounted();
  return mounted ? createPortal(children, document.body) : null;
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}) {
  useEscape(open, onClose);
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[60]">
            <motion.div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              className={cn(
                "absolute inset-y-0 right-0 flex w-full flex-col border-l border-white/10 bg-coal shadow-2xl shadow-black",
                width,
              )}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 36 }}
            >
              <header className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-6 py-5">
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">{title}</h2>
                  {description && <p className="mt-1 text-[13px] text-smoke">{description}</p>}
                </div>
                <button onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-full border border-white/10 text-mist hover:bg-white/5 hover:text-bone" aria-label="Close">
                  <X className="size-4" />
                </button>
              </header>
              <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
              {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.06] bg-graphite/60 px-6 py-4">{footer}</footer>}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}) {
  useEscape(open, onClose);
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[70] grid place-items-center p-4">
            <motion.div
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              className={cn("relative max-h-[90dvh] w-full overflow-y-auto rounded-3xl border border-white/10 bg-graphite shadow-2xl shadow-black", width)}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            >
              <div className="px-6 pt-6">
                <h2 className="font-display text-lg font-extrabold uppercase tracking-wide">{title}</h2>
                {description && <p className="mt-1 text-[13px] text-mist">{description}</p>}
              </div>
              {children && <div className="px-6 py-5">{children}</div>}
              {footer && <div className="flex flex-wrap justify-end gap-2 px-6 pb-6 pt-1">{footer}</div>}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

type ConfirmOpts = { title: string; body?: React.ReactNode; confirmLabel?: string; tone?: "danger" | "primary" };

/** `const [confirm, dialog] = useConfirm(); if (await confirm({...})) …` — render {dialog} once. */
export function useConfirm(): [(o: ConfirmOpts) => Promise<boolean>, React.ReactNode] {
  const [state, setState] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  const dialog = (
    <Modal
      open={!!state}
      onClose={() => close(false)}
      title={
        <span className="flex items-center gap-3">
          {state?.tone !== "primary" && (
            <span className="grid size-9 place-items-center rounded-xl bg-danger/15 text-danger">
              <AlertTriangle className="size-4" />
            </span>
          )}
          {state?.title}
        </span>
      }
      description={state?.body}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button variant={state?.tone === "primary" ? "primary" : "danger"} size="sm" onClick={() => close(true)} autoFocus>
            {state?.confirmLabel ?? "Delete"}
          </Button>
        </>
      }
    />
  );
  return [confirm, dialog];
}

/* ───────────── List editors ───────────── */

export function ListEditor({
  items,
  onChange,
  placeholder,
  addLabel = "Add item",
  multiline,
  numbered,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  addLabel?: string;
  multiline?: boolean;
  numbered?: boolean;
}) {
  const set = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      <AnimatePresence initial={false}>
        {items.map((item, i) => (
          <motion.div
            key={i}
            layout
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-start gap-2"
          >
            {numbered && (
              <span className="mt-2.5 grid size-5 shrink-0 place-items-center rounded-md bg-iron font-mono text-[10px] text-mist">{i + 1}</span>
            )}
            {multiline ? (
              <textarea rows={2} value={item} placeholder={placeholder} onChange={(e) => set(i, e.target.value)} className={cn(inputSm, "!h-auto py-2.5")} />
            ) : (
              <input value={item} placeholder={placeholder} onChange={(e) => set(i, e.target.value)} className={inputSm} />
            )}
            <RowButtons onUp={() => move(i, -1)} onDown={() => move(i, 1)} onRemove={() => onChange(items.filter((_, j) => j !== i))} first={i === 0} last={i === items.length - 1} />
          </motion.div>
        ))}
      </AnimatePresence>
      <button type="button" onClick={() => onChange([...items, ""])} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] font-semibold text-flame hover:bg-flame/10">
        <Plus className="size-3.5" /> {addLabel}
      </button>
    </div>
  );
}

export function RowButtons({
  onUp,
  onDown,
  onRemove,
  first,
  last,
}: {
  onUp?: () => void;
  onDown?: () => void;
  onRemove?: () => void;
  first?: boolean;
  last?: boolean;
}) {
  const btn = "grid size-8 place-items-center rounded-lg text-smoke transition-colors hover:bg-white/5 hover:text-bone disabled:opacity-30";
  return (
    <div className="mt-1 flex shrink-0 items-center">
      {onUp && (
        <button type="button" className={btn} onClick={onUp} disabled={first} aria-label="Move up">
          <ArrowUp className="size-3.5" />
        </button>
      )}
      {onDown && (
        <button type="button" className={btn} onClick={onDown} disabled={last} aria-label="Move down">
          <ArrowDown className="size-3.5" />
        </button>
      )}
      {onRemove && (
        <button type="button" className={cn(btn, "hover:bg-danger/10 hover:text-danger")} onClick={onRemove} aria-label="Remove">
          <Trash2 className="size-3.5" />
        </button>
      )}
    </div>
  );
}

/** Generic editor for rows of {key: string} objects (nutrition facts, FAQs, stats…). */
export function PairListEditor<K extends string>({
  rows,
  onChange,
  fields,
  addLabel = "Add row",
}: {
  rows: Record<K, string>[];
  onChange: (rows: Record<K, string>[]) => void;
  fields: { key: K; placeholder: string; multiline?: boolean; className?: string }[];
  addLabel?: string;
}) {
  const blank = Object.fromEntries(fields.map((f) => [f.key, ""])) as Record<K, string>;
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className={cn("grid flex-1 gap-2", fields.some((f) => f.multiline) ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2")}>
            {fields.map((f) =>
              f.multiline ? (
                <textarea
                  key={f.key}
                  rows={2}
                  placeholder={f.placeholder}
                  value={row[f.key] ?? ""}
                  onChange={(e) => onChange(rows.map((r, j) => (j === i ? { ...r, [f.key]: e.target.value } : r)))}
                  className={cn(inputSm, "!h-auto py-2.5", f.className)}
                />
              ) : (
                <input
                  key={f.key}
                  placeholder={f.placeholder}
                  value={row[f.key] ?? ""}
                  onChange={(e) => onChange(rows.map((r, j) => (j === i ? { ...r, [f.key]: e.target.value } : r)))}
                  className={cn(inputSm, f.className)}
                />
              ),
            )}
          </div>
          <RowButtons onUp={() => move(i, -1)} onDown={() => move(i, 1)} onRemove={() => onChange(rows.filter((_, j) => j !== i))} first={i === 0} last={i === rows.length - 1} />
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, { ...blank }])} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] font-semibold text-flame hover:bg-flame/10">
        <Plus className="size-3.5" /> {addLabel}
      </button>
    </div>
  );
}

export function TagInput({
  value,
  onChange,
  placeholder = "Type and press Enter",
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState("");
  const add = () => {
    const parts = text
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .filter((t) => !value.includes(t));
    if (parts.length) onChange([...value, ...parts]);
    setText("");
  };
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-coal px-2 py-1.5 focus-within:border-flame focus-within:ring-4 focus-within:ring-flame/15">
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-lg bg-iron px-2 py-1 text-[12px] font-semibold text-mist">
          {t}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} className="text-smoke hover:text-danger" aria-label={`Remove ${t}`}>
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={add}
        placeholder={value.length ? "" : placeholder}
        className="h-7 min-w-[120px] flex-1 bg-transparent px-1 text-[13.5px] text-bone outline-none placeholder:text-smoke/70"
      />
    </div>
  );
}

export function ColorPicker({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {ACCENTS.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={cn(
            "size-8 rounded-full border-2 transition-transform hover:scale-110",
            value?.toLowerCase() === c ? "border-bone" : "border-transparent",
          )}
          style={{ background: c }}
          aria-label={`Use ${c}`}
        />
      ))}
      <label className="relative grid size-8 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-white/30 text-smoke hover:text-bone">
        <Plus className="size-3.5" />
        <input type="color" value={value ?? "#ff5b1f"} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      <input
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        placeholder="#ff5b1f"
        className={cn(inputSm, "!w-28 font-mono")}
        maxLength={20}
      />
    </div>
  );
}

/* ───────────── Images ───────────── */

async function doUpload(file: File): Promise<string | null> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await uploadImage(fd);
  if (!res.ok) {
    toast.error(res.error);
    return null;
  }
  return res.data.url;
}

function UrlAdder({ onAdd }: { onAdd: (url: string) => void }) {
  const [url, setUrl] = useState("");
  const submit = () => {
    const u = url.trim();
    if (!u) return;
    if (!/^(https?:\/\/|\/)/.test(u)) {
      toast.error("Use a full https:// URL or a /path on this site");
      return;
    }
    onAdd(u);
    setUrl("");
  };
  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Link2 className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-smoke" />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Paste image URL"
          className={cn(inputSm, "pl-9")}
        />
      </div>
      <Button type="button" variant="outline" size="sm" className="!h-10 !rounded-xl" onClick={submit}>
        Add
      </Button>
    </div>
  );
}

/** Single image field (category, banner, variant). */
export function ImageUploader({
  value,
  onChange,
  aspect = "aspect-video",
}: {
  value: string | null;
  onChange: (v: string | null) => void;
  aspect?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    const url = await doUpload(f);
    setBusy(false);
    if (url) onChange(url);
  };
  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files[0]);
        }}
        className={cn("stage group relative grid place-items-center overflow-hidden rounded-2xl border border-dashed border-white/15", aspect)}
      >
        {value ? (
          <>
            <AdminThumb src={value} alt="" size={0} className="absolute inset-0 size-full rounded-none border-0" />
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
              <Button type="button" size="sm" variant="light" onClick={() => ref.current?.click()}>
                Replace
              </Button>
              <Button type="button" size="sm" variant="danger" onClick={() => onChange(null)}>
                Remove
              </Button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => ref.current?.click()} className="flex flex-col items-center gap-2 p-6 text-smoke hover:text-bone">
            {busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
            <span className="text-[12.5px] font-semibold">Drop an image or click to upload</span>
            <span className="text-[11px]">JPG, PNG, WEBP or AVIF · max 5 MB</span>
          </button>
        )}
        {busy && value && (
          <div className="absolute inset-0 grid place-items-center bg-black/60">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}
      </div>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      <UrlAdder onAdd={onChange} />
    </div>
  );
}

/** Multi-image gallery: upload, paste URL, drag or arrow to reorder, first image = main. */
export function ImageGallery({ images, onChange }: { images: string[]; onChange: (v: string[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    setBusy(list.length);
    const urls: string[] = [];
    for (const f of list) {
      const u = await doUpload(f);
      if (u) urls.push(u);
      setBusy((b) => b - 1);
    }
    if (urls.length) onChange([...images, ...urls]);
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length || from === to) return;
    const next = [...images];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    onChange(next);
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-5">
        {images.map((src, i) => (
          <motion.div
            layout
            key={src + i}
            draggable
            onDragStart={() => setDrag(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (drag !== null) move(drag, i);
              setDrag(null);
            }}
            onDragEnd={() => setDrag(null)}
            className={cn(
              "group relative aspect-square cursor-grab overflow-hidden rounded-2xl border bg-coal active:cursor-grabbing",
              i === 0 ? "border-flame/60" : "border-white/10",
              drag === i && "opacity-40",
            )}
          >
            <AdminThumb src={src} alt={`Image ${i + 1}`} size={0} className="absolute inset-0 size-full rounded-none border-0" />
            {i === 0 && (
              <span className="absolute left-2 top-2 rounded-full bg-flame px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-night">Main</span>
            )}
            <span className="absolute right-2 top-2 rounded-md bg-black/50 p-1 text-mist opacity-0 transition-opacity group-hover:opacity-100">
              <GripVertical className="size-3.5" />
            </span>
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-gradient-to-t from-black/80 to-transparent p-2 pt-6 opacity-0 transition-opacity group-hover:opacity-100">
              <IconBtn label="Move left" onClick={() => move(i, i - 1)} disabled={i === 0}>
                <ArrowUp className="size-3.5 -rotate-90" />
              </IconBtn>
              <IconBtn label="Move right" onClick={() => move(i, i + 1)} disabled={i === images.length - 1}>
                <ArrowUp className="size-3.5 rotate-90" />
              </IconBtn>
              <IconBtn label="Remove" danger onClick={() => onChange(images.filter((_, j) => j !== i))}>
                <Trash2 className="size-3.5" />
              </IconBtn>
            </div>
          </motion.div>
        ))}
        <button
          type="button"
          onClick={() => ref.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
          }}
          className="grid aspect-square place-items-center rounded-2xl border border-dashed border-white/15 text-smoke transition-colors hover:border-flame/60 hover:text-bone"
        >
          <span className="flex flex-col items-center gap-1.5 text-[11.5px] font-semibold">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <Upload className="size-5" />}
            {busy ? `Uploading ${busy}…` : "Upload"}
          </span>
        </button>
      </div>
      <input ref={ref} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
      <UrlAdder onAdd={(u) => onChange([...images, u])} />
      <p className="text-[11.5px] text-smoke">Drag to reorder. The first image is the main product image.</p>
    </div>
  );
}

function IconBtn({ children, onClick, label, disabled, danger }: { children: React.ReactNode; onClick: () => void; label: string; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn("grid size-7 place-items-center rounded-lg bg-white/10 text-bone backdrop-blur hover:bg-white/20 disabled:opacity-30", danger && "hover:bg-danger hover:text-night")}
    >
      {children}
    </button>
  );
}
