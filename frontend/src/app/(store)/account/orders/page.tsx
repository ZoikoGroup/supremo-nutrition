import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CreditCard, PackageSearch, Truck } from "lucide-react";
import { FilterTabs } from "@/components/account/filter-tabs";
import { ItemThumbs, MiniProgress, isActiveOrder, itemCount } from "@/components/account/order-utils";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, StatusBadge } from "@/components/ui/misc";
import { Stagger, StaggerItem } from "@/components/ui/reveal";
import { api } from "@/lib/api";
import type { Order } from "@/lib/types";
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

const FILTERS = {
  all: { label: "All", test: () => true },
  active: { label: "Active", test: (o: Order) => isActiveOrder(o) },
  delivered: { label: "Delivered", test: (o: Order) => o.status === "DELIVERED" },
  closed: { label: "Cancelled & returned", test: (o: Order) => o.status === "CANCELLED" || o.status === "RETURNED" },
} as const;
type FilterKey = keyof typeof FILTERS;

export default async function OrdersPage({ searchParams }: PageProps<"/account/orders">) {
  const [{ filter: raw }, orders] = await Promise.all([searchParams, api<Order[]>("/api/account/orders")]);
  const filter: FilterKey = typeof raw === "string" && raw in FILTERS ? (raw as FilterKey) : "all";
  const shown = orders.filter(FILTERS[filter].test);

  const tabs = (Object.keys(FILTERS) as FilterKey[]).map((k) => ({
    key: k,
    label: FILTERS[k].label,
    href: k === "all" ? "/account/orders" : `/account/orders?filter=${k}`,
    count: orders.filter(FILTERS[k].test).length,
  }));

  return (
    <div>
      <div className="mb-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2">Order history</p>
          <h2 className="h-display text-4xl sm:text-5xl">Your orders</h2>
        </div>
      </div>
      <div className="mb-6">
        <FilterTabs tabs={tabs} current={filter} id="orders-filter" />
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="size-7" />}
          title={orders.length ? "Nothing here" : "No orders yet"}
          body={orders.length ? "No orders match this filter." : "When you place an order it will appear here with live tracking."}
          action={
            orders.length ? (
              <ButtonLink href="/account/orders" variant="outline">
                Show all orders
              </ButtonLink>
            ) : (
              <ButtonLink href="/shop">Start shopping</ButtonLink>
            )
          }
        />
      ) : (
        <Stagger key={filter} className="space-y-4">
          {shown.map((o) => {
            const count = itemCount(o);
            return (
              <StaggerItem key={o.id}>
                <article className="card group overflow-hidden transition-all duration-300 hover:border-white/15">
                  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-coal/50 px-5 py-4 sm:px-6">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
                      <div>
                        <p className="text-smoke">Order</p>
                        <p className="font-mono text-sm font-medium text-bone">#{o.orderNumber}</p>
                      </div>
                      <div>
                        <p className="text-smoke">Placed</p>
                        <p className="text-sm font-semibold text-bone">{formatDate(o.createdAt)}</p>
                      </div>
                      <div>
                        <p className="text-smoke">Total</p>
                        <p className="font-display text-sm font-extrabold tabular-nums text-bone">{formatPrice(o.total)}</p>
                      </div>
                    </div>
                    <StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />
                  </header>
                  <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
                    <ItemThumbs items={o.items} />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-semibold text-bone">
                        {o.items[0]?.name}
                        {o.items.length > 1 && <span className="text-smoke"> + {o.items.length - 1} more</span>}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-smoke">
                        <span>
                          {count} item{count === 1 ? "" : "s"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CreditCard className="size-3.5" />
                          {o.paymentMethod === "COD" ? "Cash on delivery" : "Card"}
                        </span>
                        {o.trackingNumber && (
                          <span className="inline-flex items-center gap-1">
                            <Truck className="size-3.5" /> {o.courier ?? "Courier"} · {o.trackingNumber}
                          </span>
                        )}
                        {o.status === "DELIVERED" && o.deliveredAt && <span className="text-success">Delivered {formatDate(o.deliveredAt)}</span>}
                        {isActiveOrder(o) && o.estimatedDelivery && <span className="text-sun">Arriving by {formatDate(o.estimatedDelivery)}</span>}
                      </p>
                      <MiniProgress status={o.status} className="mt-3 max-w-md" />
                    </div>
                    <ButtonLink
                      href={`/account/orders/${o.orderNumber}`}
                      variant={isActiveOrder(o) ? "primary" : "outline"}
                      size="sm"
                      className="shrink-0 self-start sm:self-center"
                    >
                      {isActiveOrder(o) ? "View / Track" : "View order"}
                      <ArrowRight className="size-3.5 transition-transform group-hover/btn:translate-x-0.5" />
                    </ButtonLink>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </Stagger>
      )}

      {orders.length > 0 && (
        <p className="mt-8 text-center text-xs text-smoke">
          Need a hand with an order?{" "}
          <Link href="/contact" className="font-semibold text-mist underline underline-offset-4 hover:text-bone">
            Contact our team
          </Link>
        </p>
      )}
    </div>
  );
}
