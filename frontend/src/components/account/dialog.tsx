"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const subscribe = () => () => {};
const useMounted = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

/** Accessible modal: portal, backdrop blur, Esc / backdrop to close, focuses the first field, locks scroll. */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  tone = "default",
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  tone?: "default" | "danger";
}) {
  const mounted = useMounted();
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const t = setTimeout(() => {
      const el = panel.current?.querySelector<HTMLElement>(
        "input:not([type=hidden]):not([disabled]), select, textarea, button[data-autofocus]",
      );
      (el ?? panel.current)?.focus();
    }, 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
      }
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-night/70 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === "string" ? title : undefined}
            tabIndex={-1}
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className={cn(
              "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-graphite shadow-[0_40px_120px_-20px_rgba(0,0,0,.8)] outline-none sm:rounded-3xl",
              { sm: "sm:max-w-md", md: "sm:max-w-xl", lg: "sm:max-w-2xl" }[size],
            )}
          >
            <span className={cn("absolute inset-x-0 top-0 h-[2px]", tone === "danger" ? "bg-danger" : "spectrum")} aria-hidden />
            <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-6 sm:px-7">
              <div>
                <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">{title}</h2>
                {description && <p className="mt-1.5 text-sm text-mist">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="-mr-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-smoke transition-all hover:rotate-90 hover:bg-white/5 hover:text-bone"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 pb-6 sm:px-7">{children}</div>
            {footer && (
              <div className="flex flex-col-reverse gap-3 border-t border-white/[0.06] bg-coal/60 px-6 py-4 sm:flex-row sm:justify-end sm:px-7">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** Simple confirm dialog. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Confirm",
  pending,
  tone = "danger",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body?: React.ReactNode;
  confirmLabel?: string;
  pending?: boolean;
  tone?: "default" | "danger";
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      tone={tone}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-full border border-white/15 px-6 text-xs font-bold uppercase tracking-[0.08em] text-bone transition-colors hover:border-white/40 hover:bg-white/5"
          >
            Keep it
          </button>
          <button
            type="button"
            data-autofocus
            disabled={pending}
            onClick={onConfirm}
            className={cn(
              "h-11 rounded-full px-6 text-xs font-bold uppercase tracking-[0.08em] transition-colors disabled:opacity-50",
              tone === "danger" ? "bg-danger text-night hover:bg-danger/85" : "bg-flame text-night hover:bg-flame-soft",
            )}
          >
            {pending ? "Working…" : confirmLabel}
          </button>
        </>
      }
    >
      {body && <div className="text-sm text-mist">{body}</div>}
    </Dialog>
  );
}
