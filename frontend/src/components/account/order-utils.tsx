import { ProductImage } from "@/components/ui/product-image";
import type { Order, OrderItem, OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export const TRACK_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: "Placed" },
  { status: "CONFIRMED", label: "Confirmed" },
  { status: "PROCESSING", label: "Packed" },
  { status: "SHIPPED", label: "Shipped" },
  { status: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  { status: "DELIVERED", label: "Delivered" },
];

export const ACTIVE_STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY"];

export function stepIndex(status: OrderStatus) {
  return TRACK_STEPS.findIndex((s) => s.status === status);
}

export function isActiveOrder(o: Pick<Order, "status">) {
  return ACTIVE_STATUSES.includes(o.status);
}

export function itemCount(o: Pick<Order, "items">) {
  return o.items.reduce((n, i) => n + i.quantity, 0);
}

/** Thin progress bar for order cards. */
export function MiniProgress({ status, className }: { status: OrderStatus; className?: string }) {
  const idx = stepIndex(status);
  const closed = idx < 0;
  const pct = closed ? 100 : ((idx + 1) / TRACK_STEPS.length) * 100;
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-white/[0.06]", className)} aria-hidden>
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-700",
          closed ? "bg-smoke/40" : status === "DELIVERED" ? "bg-success" : "spectrum animate-spectrum",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Overlapping product thumbnails. */
export function ItemThumbs({ items, max = 4, size = "md" }: { items: Pick<OrderItem, "id" | "image" | "name">[]; max?: number; size?: "sm" | "md" }) {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  const box = size === "sm" ? "size-11" : "size-14";
  return (
    <div className="flex -space-x-3">
      {shown.map((i) => (
        <div key={i.id} className={cn("stage relative shrink-0 overflow-hidden rounded-xl border-2 border-graphite", box)} title={i.name}>
          <ProductImage src={i.image} alt={i.name} fill sizes="56px" className="p-1" />
        </div>
      ))}
      {rest > 0 && (
        <div className={cn("grid shrink-0 place-items-center rounded-xl border-2 border-graphite bg-iron text-xs font-bold text-mist", box)}>
          +{rest}
        </div>
      )}
    </div>
  );
}
