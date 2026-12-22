import { Star } from "lucide-react";
import { cn, formatPrice, percentOff, STATUS_TONE, titleCase } from "@/lib/utils";

export function Price({
  price,
  compareAt,
  className,
  size = "md",
}: {
  price: number;
  compareAt?: number | null;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const off = percentOff(price, compareAt);
  const text = { sm: "text-sm", md: "text-base", lg: "text-xl", xl: "text-3xl" }[size];
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-1", className)}>
      <span className={cn("font-display font-extrabold tabular-nums text-bone", text)}>{formatPrice(price)}</span>
      {off > 0 && (
        <>
          <s className="text-sm text-smoke tabular-nums">{formatPrice(compareAt!)}</s>
          <span className="rounded-full bg-volt/15 px-2 py-0.5 text-[11px] font-bold text-volt">-{off}%</span>
        </>
      )}
    </span>
  );
}

export function Stars({ rating, size = 14, className }: { rating: number; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${rating.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, rating - i + 1));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star className="absolute inset-0 text-steel" style={{ width: size, height: size }} fill="currentColor" strokeWidth={0} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="text-sun" style={{ width: size, height: size }} fill="currentColor" strokeWidth={0} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function StatusBadge({ status, label, className }: { status: string; label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider",
        STATUS_TONE[status] ?? "bg-white/10 text-mist",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {label ?? titleCase(status)}
    </span>
  );
}

export function Pill({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-mist",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  sub,
  align = "left",
  className,
  action,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  sub?: string;
  align?: "left" | "center";
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 md:flex-row md:items-end md:justify-between",
        align === "center" && "items-center text-center md:flex-col md:items-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && (
          <p className="eyebrow mb-3 flex items-center gap-2">
            <span className="spectrum h-px w-8" />
            {eyebrow}
          </p>
        )}
        <h2 className="h-display text-4xl sm:text-5xl lg:text-6xl">{title}</h2>
        {sub && <p className="mt-4 text-base text-mist">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  body?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("card flex flex-col items-center px-6 py-16 text-center", className)}>
      {icon && (
        <div className="relative mb-5 grid size-16 place-items-center rounded-2xl bg-iron text-flame">
          <span className="spectrum absolute inset-x-3 -bottom-px h-px" />
          {icon}
        </div>
      )}
      <h3 className="font-display text-xl font-extrabold uppercase">{title}</h3>
      {body && <p className="mt-2 max-w-sm text-sm text-mist">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
