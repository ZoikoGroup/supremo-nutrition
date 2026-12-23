import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

/** Format integer pence as GBP, e.g. 2469 → "£24.69". */
export function formatPrice(pence: number) {
  return gbp.format(pence / 100);
}

export function formatDate(d: Date | string, opts?: Intl.DateTimeFormatOptions) {
  return new Date(d).toLocaleDateString("en-GB", opts ?? { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(d: Date | string) {
  return new Date(d).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function percentOff(price: number, compare: number | null | undefined) {
  if (!compare || compare <= price) return 0;
  return Math.round(((compare - price) / compare) * 100);
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function titleCase(s: string) {
  return s
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Product names are long ("Ultimate X …"); split into the "Ultimate" kicker and the rest for display. */
export function splitName(name: string): [string | null, string] {
  const m = name.match(/^(Ultimate|Nootropic)\s+(.*)$/);
  return m ? [m[1], m[2]] : [null, name];
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURNED: "Returned",
};

export const STATUS_TONE: Record<string, string> = {
  PENDING: "bg-warning/15 text-warning",
  CONFIRMED: "bg-cyan/15 text-cyan",
  PROCESSING: "bg-cyan/15 text-cyan",
  SHIPPED: "bg-berry/15 text-berry",
  OUT_FOR_DELIVERY: "bg-sun/15 text-sun",
  DELIVERED: "bg-success/15 text-success",
  CANCELLED: "bg-danger/15 text-danger",
  RETURNED: "bg-smoke/20 text-mist",
  PAID: "bg-success/15 text-success",
  CAPTURED: "bg-success/15 text-success",
  REFUNDED: "bg-smoke/20 text-mist",
  PARTIALLY_REFUNDED: "bg-sun/15 text-sun",
  FAILED: "bg-danger/15 text-danger",
  VOID: "bg-smoke/20 text-mist",
  CREATED: "bg-warning/15 text-warning",
  PROCESSED: "bg-success/15 text-success",
  REQUESTED: "bg-warning/15 text-warning",
  APPROVED: "bg-cyan/15 text-cyan",
  REJECTED: "bg-danger/15 text-danger",
  PICKED_UP: "bg-berry/15 text-berry",
  RECEIVED: "bg-sun/15 text-sun",
  IN_STOCK: "bg-success/15 text-success",
  LOW: "bg-warning/15 text-warning",
  OUT: "bg-danger/15 text-danger",
  NEW: "bg-flame/15 text-flame",
  READ: "bg-cyan/15 text-cyan",
  RESOLVED: "bg-success/15 text-success",
  REVIEWING: "bg-sun/15 text-sun",
  DECLINED: "bg-danger/15 text-danger",
};
