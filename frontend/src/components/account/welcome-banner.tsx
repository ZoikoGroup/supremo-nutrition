"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, PartyPopper, X } from "lucide-react";
import { toast } from "sonner";
import { ButtonLink } from "@/components/ui/button";

const COLORS = ["#ff3d8b", "#ff5b1f", "#ffc21a", "#7ee03a", "#19c6ff"];
// deterministic "confetti" so server and client agree
const BITS = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 7) * 0.12,
  rotate: (i * 53) % 360,
  color: COLORS[i % COLORS.length],
  w: 5 + (i % 3) * 3,
}));

export function WelcomeBanner({ name }: { name: string }) {
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText("SUPREMO10");
      setCopied(true);
      toast.success("Code copied", { description: "SUPREMO10 — 10% off your first order" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Your code: SUPREMO10");
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="spectrum-border relative mb-8 overflow-hidden rounded-3xl bg-graphite"
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {BITS.map((b, i) => (
              <motion.span
                key={i}
                className="absolute top-0 rounded-[2px]"
                style={{ left: `${b.left}%`, width: b.w, height: b.w * 1.6, background: b.color }}
                initial={{ y: -20, opacity: 0, rotate: 0 }}
                animate={{ y: 240, opacity: [0, 1, 1, 0], rotate: b.rotate + 360 }}
                transition={{ duration: 2.4, delay: b.delay, ease: "easeOut" }}
              />
            ))}
          </div>
          <div className="absolute -right-20 -top-20 size-64 rounded-full bg-flame/20 blur-3xl" aria-hidden />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-smoke hover:bg-white/5 hover:text-bone"
            aria-label="Dismiss"
          >
            <X className="size-4" />
          </button>
          <div className="relative flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <motion.div
                initial={{ rotate: -20, scale: 0.4 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 12, delay: 0.2 }}
                className="grid size-14 shrink-0 place-items-center rounded-2xl bg-sun/15 text-sun"
              >
                <PartyPopper className="size-7" />
              </motion.div>
              <div>
                <p className="eyebrow mb-1.5">You&apos;re in</p>
                <h2 className="font-display text-2xl font-black uppercase sm:text-3xl">Welcome to the club, {name}!</h2>
                <p className="mt-1.5 max-w-md text-sm text-mist">Here&apos;s 10% off your first order. Apply it at checkout — it&apos;s on us.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={copy}
                className="group flex h-12 items-center gap-3 rounded-2xl border border-dashed border-sun/50 bg-sun/[0.06] px-5 font-mono text-lg font-bold tracking-[0.2em] text-sun transition-colors hover:bg-sun/10"
              >
                SUPREMO10
                {copied ? <Check className="size-4" /> : <Copy className="size-4 opacity-60 group-hover:opacity-100" />}
              </button>
              <ButtonLink href="/shop">Start shopping</ButtonLink>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
