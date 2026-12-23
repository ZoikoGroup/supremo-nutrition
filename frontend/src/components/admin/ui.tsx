// Server-safe admin layout primitives (no hooks).
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  back,
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 lg:mb-8 lg:flex-row lg:items-end lg:justify-between", className)}>
      <div className="min-w-0">
        {back && (
          <Link
            href={back.href}
            className="mb-3 inline-flex items-center gap-1 text-[12px] font-semibold text-smoke transition-colors hover:text-bone"
          >
            <ChevronLeft className="size-3.5" /> {back.label}
          </Link>
        )}
        {eyebrow && (
          <p className="eyebrow mb-2 flex items-center gap-2">
            <span className="spectrum h-px w-6" />
            {eyebrow}
          </p>
        )}
        <h1 className="h-display text-3xl sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[14px] text-mist">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  id,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("rounded-2xl border border-white/[0.06] bg-graphite/70", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.05] px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="font-display text-[15px] font-extrabold uppercase tracking-wide">{title}</h2>}
            {description && <p className="mt-0.5 text-[12.5px] text-smoke">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Horizontally scrollable table wrapper with sticky header styling. */
export function TableWrap({ children, className, maxHeight }: { children: React.ReactNode; className?: string; maxHeight?: string }) {
  return (
    <div className={cn("overflow-auto", className)} style={maxHeight ? { maxHeight } : undefined}>
      <table className="admin-table w-full min-w-[720px] border-separate border-spacing-0 text-left text-[13.5px]">{children}</table>
    </div>
  );
}

export function Th({ children, className, align }: { children?: React.ReactNode; className?: string; align?: "right" | "center" }) {
  return (
    <th
      className={cn(
        "sticky top-0 z-10 whitespace-nowrap border-b border-white/[0.06] bg-iron/95 px-4 py-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-smoke backdrop-blur first:pl-5 last:pr-5",
        align === "right" && "text-right",
        align === "center" && "text-center",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
  align,
  colSpan,
}: {
  children?: React.ReactNode;
  className?: string;
  align?: "right" | "center";
  colSpan?: number;
}) {
  return (
    <td
      colSpan={colSpan}
      className={cn(
        "border-b border-white/[0.04] px-4 py-3 align-middle first:pl-5 last:pr-5",
        align === "right" && "text-right tabular-nums",
        align === "center" && "text-center",
        className,
      )}
    >
      {children}
    </td>
  );
}

export const rowClass = "group transition-colors hover:bg-white/[0.025]";

export function EmptyRow({ colSpan, title, body }: { colSpan: number; title: string; body?: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-5 py-16 text-center">
        <p className="font-display text-lg font-extrabold uppercase">{title}</p>
        {body && <p className="mt-1 text-sm text-smoke">{body}</p>}
      </td>
    </tr>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone = "default",
  icon,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "default" | "flame" | "warning" | "danger" | "success" | "cyan";
  icon?: React.ReactNode;
}) {
  const toneCls = {
    default: "text-bone",
    flame: "text-flame",
    warning: "text-warning",
    danger: "text-danger",
    success: "text-success",
    cyan: "text-cyan",
  }[tone];
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70 p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-smoke">{label}</p>
        {icon && <span className={cn("opacity-80", toneCls)}>{icon}</span>}
      </div>
      <p className={cn("mt-2 font-display text-2xl font-extrabold tabular-nums sm:text-[28px]", toneCls)}>{value}</p>
      {hint && <p className="mt-1 text-[12px] text-smoke">{hint}</p>}
    </div>
  );
}

export function KeyVal({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-4 py-1.5 text-[13.5px]", className)}>
      <span className="text-smoke">{label}</span>
      <span className="text-right text-bone">{children}</span>
    </div>
  );
}

export function Mono({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("font-mono text-[12px] text-mist", className)}>{children}</span>;
}

export function AddressBlock({ address }: { address: Record<string, string | null | undefined> | null | undefined }) {
  if (!address) return <p className="text-sm text-smoke">No address</p>;
  const lines = [
    address.line1,
    address.line2,
    [address.city, address.state].filter(Boolean).join(", "),
    address.postalCode,
    address.country,
  ].filter(Boolean);
  return (
    <div className="text-[13.5px] leading-relaxed text-mist">
      <p className="font-semibold text-bone">{address.fullName}</p>
      {lines.map((l, i) => (
        <p key={i}>{l}</p>
      ))}
      {address.phone && <p className="mt-1 text-smoke">{address.phone}</p>}
    </div>
  );
}

/** Message shown when an admin API call fails on the server. */
export function LoadError({ error }: { error: string }) {
  return (
    <div className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-sm text-danger">
      <p className="font-semibold">Couldn&apos;t load this page</p>
      <p className="mt-1 text-danger/80">{error}</p>
    </div>
  );
}
