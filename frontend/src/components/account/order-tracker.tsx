"use client";

import { motion, useReducedMotion } from "motion/react";
import { Check, CircleCheckBig, ClipboardCheck, Home, PackageOpen, ShoppingBag, Truck, XCircle } from "lucide-react";
import type { OrderEvent, OrderStatus } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";
import { TRACK_STEPS, stepIndex } from "./order-utils";

const ICONS = [ShoppingBag, ClipboardCheck, PackageOpen, Truck, Home, CircleCheckBig];
const ease = [0.22, 1, 0.36, 1] as const;

/** Visual stepper Placed → Delivered. Cancelled / returned orders show how far they got. */
export function OrderTracker({ status, events, createdAt }: { status: OrderStatus; events: OrderEvent[]; createdAt: string }) {
  const reduce = useReducedMotion();
  const closed = status === "CANCELLED" || status === "RETURNED";

  // when each step was reached (earliest event of that status)
  const reachedAt: Record<string, string> = { PENDING: createdAt };
  for (const e of [...events].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt))) {
    if (!reachedAt[e.status]) reachedAt[e.status] = e.createdAt;
  }

  let current = stepIndex(status);
  if (closed) {
    // furthest step the order reached before closing
    current = TRACK_STEPS.reduce((max, s, i) => (reachedAt[s.status] ? i : max), 0);
    if (status === "RETURNED") current = TRACK_STEPS.length - 1;
  }
  const pct = (current / (TRACK_STEPS.length - 1)) * 100;
  const done = status === "DELIVERED";

  return (
    <div>
      {/* desktop: horizontal */}
      <ol className="relative hidden grid-cols-6 md:grid">
        <div className="absolute left-[8.33%] right-[8.33%] top-6 h-1 rounded-full bg-white/[0.06]" aria-hidden>
          <motion.div
            className={cn("h-full rounded-full", closed ? "bg-smoke/50" : done ? "bg-success" : "spectrum animate-spectrum")}
            initial={reduce ? false : { width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 1.2, ease, delay: 0.2 }}
          />
        </div>
        {TRACK_STEPS.map((s, i) => (
          <Step key={s.status} i={i} label={s.label} at={reachedAt[s.status]} current={current} closed={closed} done={done} reduce={!!reduce} />
        ))}
      </ol>

      {/* mobile: vertical */}
      <ol className="relative space-y-5 md:hidden">
        <div className="absolute bottom-6 left-[23px] top-6 w-1 rounded-full bg-white/[0.06]" aria-hidden>
          <motion.div
            className={cn("w-full rounded-full", closed ? "bg-smoke/50" : done ? "bg-success" : "spectrum")}
            initial={reduce ? false : { height: 0 }}
            animate={{ height: `${pct}%` }}
            transition={{ duration: 1.2, ease, delay: 0.2 }}
          />
        </div>
        {TRACK_STEPS.map((s, i) => (
          <Step key={s.status} i={i} label={s.label} at={reachedAt[s.status]} current={current} closed={closed} done={done} reduce={!!reduce} vertical />
        ))}
      </ol>

      {closed && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-danger/20 bg-danger/[0.07] px-4 py-3 text-sm text-mist">
          <XCircle className="size-5 shrink-0 text-danger" />
          <span suppressHydrationWarning>
            This order was <strong className="text-bone">{status === "CANCELLED" ? "cancelled" : "returned"}</strong>
            {reachedAt[status] ? ` on ${formatDateTime(reachedAt[status])}` : ""}.
          </span>
        </div>
      )}
    </div>
  );
}

function Step({
  i,
  label,
  at,
  current,
  closed,
  done,
  reduce,
  vertical,
}: {
  i: number;
  label: string;
  at?: string;
  current: number;
  closed: boolean;
  done: boolean;
  reduce: boolean;
  vertical?: boolean;
}) {
  const Icon = ICONS[i];
  const complete = i < current || (i === current && (done || closed));
  const isCurrent = i === current && !done && !closed;
  return (
    <li className={cn("relative flex", vertical ? "items-center gap-4" : "flex-col items-center text-center")}>
      <motion.div
        initial={reduce ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease, delay: 0.15 + i * 0.12 }}
        className="relative"
      >
        {isCurrent && <span className="animate-pulse-ring absolute inset-0 rounded-2xl bg-flame/40" aria-hidden />}
        <span
          className={cn(
            "relative grid size-12 place-items-center rounded-2xl border transition-colors",
            complete && (closed ? "border-transparent bg-steel text-mist" : "border-transparent bg-success text-night"),
            isCurrent && "border-transparent bg-flame text-night shadow-[0_0_30px_-4px_rgba(255,91,31,.7)]",
            !complete && !isCurrent && "border-white/10 bg-coal text-smoke",
          )}
        >
          {complete && !isCurrent ? <Check className="size-5" strokeWidth={3} /> : <Icon className="size-5" />}
        </span>
      </motion.div>
      <div className={cn(vertical ? "" : "mt-3 px-1")}>
        <p className={cn("text-sm font-bold", isCurrent ? "text-flame" : complete ? "text-bone" : "text-smoke")}>{label}</p>
        <p className="mt-0.5 text-[11px] text-smoke" suppressHydrationWarning>{at && (complete || isCurrent) ? formatDateTime(at) : isCurrent ? "In progress" : "\u00a0"}</p>
      </div>
    </li>
  );
}
