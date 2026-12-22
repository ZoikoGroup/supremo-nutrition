"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useInView } from "motion/react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { compactPrice } from "@/lib/admin";
import { cn, formatPrice, titleCase } from "@/lib/utils";

/** Categorical order, validated on the dark surface (#16161c) for lightness band, CVD and contrast. */
export const SERIES = ["#ff5b1f", "#1aa3dc", "#c99300", "#ff3d8b", "#4fae1e", "#8f6cf2"];

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

/* ───────────── Count-up number ───────────── */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    const c = animate(0, value, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        el.textContent = format(v);
      },
    });
    return () => c.stop();
  }, [value, inView, format]);
  return <span ref={ref}>{format(value)}</span>;
}

/* ───────────── KPI card ───────────── */
const FORMATS = {
  money: (n: number) => formatPrice(Math.round(n)),
  int: (n: number) => Math.round(n).toLocaleString("en-GB"),
  pct: (n: number) => `${n.toFixed(1)}%`,
};

export function KpiCard({
  label,
  value,
  format = "int",
  delta,
  hint,
  spark,
  accent = SERIES[0],
  index = 0,
  invertDelta,
}: {
  label: string;
  value: number;
  format?: keyof typeof FORMATS;
  delta?: number | null;
  hint?: React.ReactNode;
  spark?: number[];
  accent?: string;
  index?: number;
  /** For metrics where going down is good (e.g. refunds). */
  invertDelta?: boolean;
}) {
  const good = delta === null || delta === undefined ? null : invertDelta ? delta < 0 : delta > 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70 p-5 transition-colors hover:border-white/[0.12]"
    >
      <span
        className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full opacity-[0.08] blur-2xl transition-opacity group-hover:opacity-20"
        style={{ background: accent }}
      />
      <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-smoke">{label}</p>
      <p className="mt-2.5 font-display text-[26px] font-extrabold leading-none tabular-nums sm:text-[30px]">
        <CountUp value={value} format={FORMATS[format]} />
      </p>
      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="min-w-0 text-[12px] text-smoke">
          {delta !== undefined && (
            <span
              className={cn(
                "mr-1.5 inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold tabular-nums",
                good === null ? "bg-white/5 text-mist" : good ? "bg-success/12 text-success" : "bg-danger/12 text-danger",
              )}
            >
              {delta === null ? (
                <>
                  <Minus className="size-3" /> new
                </>
              ) : (
                <>
                  {delta >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                  {Math.abs(delta).toFixed(1)}%
                </>
              )}
            </span>
          )}
          {hint}
        </div>
        {spark && spark.length > 1 && <Sparkline values={spark} color={accent} />}
      </div>
    </motion.div>
  );
}

export function Sparkline({ values, color, width = 84, height = 28 }: { values: number[]; color: string; width?: number; height?: number }) {
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * width, height - 2 - (v / max) * (height - 4)]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
  return (
    <svg width={width} height={height} className="shrink-0 overflow-visible" aria-hidden>
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

/* ───────────── Area chart (one measure at a time; never dual-axis) ───────────── */
type Point = { date: string; revenue: number; orders: number };

export function RevenueChart({ data }: { data: Point[] }) {
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 280;
  const pad = { l: 56, r: 12, t: 16, b: 28 };
  const values = data.map((d) => d[metric]);
  const max = niceMax(Math.max(...values, 0));
  const iw = Math.max(0, width - pad.l - pad.r);
  const ih = height - pad.t - pad.b;
  const x = (i: number) => pad.l + (data.length <= 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[metric]).toFixed(1)}`).join("");
  const area = data.length ? `${line}L${x(data.length - 1).toFixed(1)},${pad.t + ih}L${x(0).toFixed(1)},${pad.t + ih}Z` : "";
  const fmt = metric === "revenue" ? (v: number) => compactPrice(v) : (v: number) => String(Math.round(v));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(iw / 72))));
  const total = values.reduce((a, b) => a + b, 0);
  const color = SERIES[metric === "revenue" ? 0 : 1];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-smoke">{metric === "revenue" ? "Net revenue" : "Orders"} · period total</p>
          <p className="font-display text-2xl font-extrabold tabular-nums">{metric === "revenue" ? formatPrice(total) : total.toLocaleString("en-GB")}</p>
        </div>
        <div className="inline-flex rounded-xl border border-white/10 bg-coal p-1" role="tablist" aria-label="Chart measure">
          {(["revenue", "orders"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={metric === m}
              onClick={() => setMetric(m)}
              className={cn("relative rounded-lg px-3 py-1.5 text-[12px] font-semibold capitalize", metric === m ? "text-night" : "text-mist hover:text-bone")}
            >
              {metric === m && <motion.span layoutId="rev-metric" className="absolute inset-0 rounded-lg bg-bone" />}
              <span className="relative">{m}</span>
            </button>
          ))}
        </div>
      </div>
      <div ref={ref} className="relative" style={{ height }}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            className="block touch-none"
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const px = e.clientX - rect.left - pad.l;
              const i = Math.round((px / Math.max(1, iw)) * (data.length - 1));
              setHover(Math.max(0, Math.min(data.length - 1, i)));
            }}
            onPointerLeave={() => setHover(null)}
            role="img"
            aria-label={`${metric} per day`}
          >
            <defs>
              <linearGradient id={`fill-${metric}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={color} stopOpacity={0.32} />
                <stop offset="1" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            {ticks.map((t, i) => (
              <g key={i}>
                <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.05)" strokeDasharray={i === 0 ? undefined : "3 5"} />
                <text x={pad.l - 10} y={y(t)} dy="0.32em" textAnchor="end" className="fill-smoke font-mono text-[10px] tabular-nums">
                  {fmt(t)}
                </text>
              </g>
            ))}
            {data.map((d, i) =>
              i % labelEvery === 0 || i === data.length - 1 ? (
                <text key={d.date} x={x(i)} y={height - 8} textAnchor="middle" className="fill-smoke font-mono text-[10px]">
                  {new Date(d.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </text>
              ) : null,
            )}
            <motion.path key={`a-${metric}`} d={area} fill={`url(#fill-${metric})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.3 }} />
            <motion.path
              key={`l-${metric}-${width}`}
              d={line}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            />
            {hover !== null && data[hover] && (
              <g pointerEvents="none">
                <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="rgba(255,255,255,0.25)" />
                <circle cx={x(hover)} cy={y(data[hover][metric])} r={5} fill={color} stroke="#16161c" strokeWidth={2} />
              </g>
            )}
          </svg>
        )}
        {hover !== null && data[hover] && width > 0 && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-[150px] rounded-xl border border-white/10 bg-night/95 px-3 py-2.5 text-[12px] shadow-xl backdrop-blur"
            style={{ left: Math.min(Math.max(x(hover) + 12, 0), width - 170) }}
          >
            <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-smoke">
              {new Date(data[hover].date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
            </p>
            <p className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-mist">
                <span className="size-2 rounded-full" style={{ background: SERIES[0] }} /> Revenue
              </span>
              <span className="font-semibold tabular-nums text-bone">{formatPrice(data[hover].revenue)}</span>
            </p>
            <p className="mt-0.5 flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-mist">
                <span className="size-2 rounded-full" style={{ background: SERIES[1] }} /> Orders
              </span>
              <span className="font-semibold tabular-nums text-bone">{data[hover].orders}</span>
            </p>
          </div>
        )}
      </div>
      <details className="mt-3 text-[12px] text-smoke">
        <summary className="cursor-pointer select-none hover:text-bone">View as table</summary>
        <div className="mt-2 max-h-56 overflow-auto rounded-xl border border-white/[0.06]">
          <table className="w-full text-left tabular-nums">
            <thead className="sticky top-0 bg-iron text-[10.5px] uppercase tracking-wider">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2 text-right">Revenue</th>
                <th className="px-3 py-2 text-right">Orders</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.date} className="border-t border-white/[0.04] text-mist">
                  <td className="px-3 py-1.5">{d.date}</td>
                  <td className="px-3 py-1.5 text-right">{formatPrice(d.revenue)}</td>
                  <td className="px-3 py-1.5 text-right">{d.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/* ───────────── Donut (part-to-whole) ───────────── */
export function Donut({
  data,
  label,
  colors,
}: {
  data: { key: string; value: number; label?: string }[];
  label: string;
  colors?: Record<string, string>;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const total = data.reduce((a, b) => a + b.value, 0);
  const size = 168;
  const r = 66;
  const stroke = 18;
  const C = 2 * Math.PI * r;
  const gap = data.filter((d) => d.value > 0).length > 1 ? 3 : 0;
  const segs = useMemo(() => {
    const shown = data.filter((d) => d.value > 0);
    const lens = shown.map((d) => (d.value / Math.max(1, total)) * C);
    return shown.map((d, i) => ({
      ...d,
      color: colors?.[d.key] ?? SERIES[i % SERIES.length],
      offset: lens.slice(0, i).reduce((a, b) => a + b, 0),
      len: lens[i],
    }));
  }, [data, total, C, colors]);
  const active = segs.find((s) => s.key === hover);
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img" aria-label={label}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={stroke} />
          {segs.map((s, i) => (
            <motion.circle
              key={s.key}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={hover === s.key ? stroke + 4 : stroke}
              strokeDasharray={`${Math.max(0, s.len - gap)} ${C}`}
              strokeDashoffset={-s.offset}
              initial={{ opacity: 0 }}
              animate={{ opacity: hover && hover !== s.key ? 0.35 : 1 }}
              transition={{ delay: i * 0.06, duration: 0.4 }}
              onPointerEnter={() => setHover(s.key)}
              onPointerLeave={() => setHover(null)}
              className="cursor-pointer transition-[stroke-width]"
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-display text-2xl font-extrabold tabular-nums">{active ? active.value : total}</p>
            <p className="max-w-[90px] truncate font-mono text-[9.5px] uppercase tracking-wider text-smoke">
              {active ? (active.label ?? titleCase(active.key)) : label}
            </p>
          </div>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-1.5">
        {segs.map((s) => (
          <li
            key={s.key}
            onPointerEnter={() => setHover(s.key)}
            onPointerLeave={() => setHover(null)}
            className={cn("flex items-center justify-between gap-3 rounded-lg px-2 py-1 text-[12.5px] transition-colors", hover === s.key && "bg-white/5")}
          >
            <span className="flex min-w-0 items-center gap-2 text-mist">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
              <span className="truncate">{s.label ?? titleCase(s.key)}</span>
            </span>
            <span className="shrink-0 tabular-nums text-bone">
              {s.value} <span className="text-smoke">· {Math.round((s.value / Math.max(1, total)) * 100)}%</span>
            </span>
          </li>
        ))}
        {!segs.length && <li className="text-[12.5px] text-smoke">No data for this period</li>}
      </ul>
    </div>
  );
}

/* ───────────── Horizontal bars (one series, magnitude) ───────────── */
export function BarList({ data, format = formatPrice }: { data: { label: string; value: number }[]; format?: (n: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const total = data.reduce((a, b) => a + b.value, 0);
  if (!data.length) return <p className="text-[13px] text-smoke">No sales in this period</p>;
  return (
    <ul className="space-y-3">
      {data.map((d, i) => (
        <li key={d.label} className="group" title={`${d.label}: ${format(d.value)}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[12.5px]">
            <span className="truncate text-mist group-hover:text-bone">{d.label}</span>
            <span className="shrink-0 tabular-nums text-bone">
              {format(d.value)} <span className="text-smoke">· {Math.round((d.value / Math.max(1, total)) * 100)}%</span>
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/[0.04]">
            <motion.div
              className="h-full rounded-full"
              style={{ background: `linear-gradient(90deg, ${SERIES[0]}99, ${SERIES[0]})` }}
              initial={{ width: 0 }}
              animate={{ width: `${(d.value / max) * 100}%` }}
              transition={{ delay: 0.1 + i * 0.06, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ───────────── Split bar (2–4 parts of a whole) ───────────── */
export function SplitBar({ data }: { data: { key: string; label: string; value: number }[] }) {
  const total = data.reduce((a, b) => a + b.value, 0);
  const shown = data.filter((d) => d.value > 0);
  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full bg-white/[0.04]">
        {shown.map((d, i) => (
          <motion.div
            key={d.key}
            title={`${d.label}: ${d.value}`}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{ background: SERIES[i % SERIES.length] }}
            initial={{ width: 0 }}
            animate={{ width: `${(d.value / Math.max(1, total)) * 100}%` }}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {shown.map((d, i) => (
          <li key={d.key} className="rounded-xl border border-white/[0.05] bg-coal/60 p-3">
            <p className="flex items-center gap-2 text-[12px] text-mist">
              <span className="size-2.5 rounded-full" style={{ background: SERIES[i % SERIES.length] }} />
              {d.label}
            </p>
            <p className="mt-1 font-display text-xl font-extrabold tabular-nums">
              {d.value} <span className="text-[12px] font-semibold text-smoke">{Math.round((d.value / Math.max(1, total)) * 100)}%</span>
            </p>
          </li>
        ))}
        {!shown.length && <li className="text-[12.5px] text-smoke">No orders in this period</li>}
      </ul>
    </div>
  );
}
