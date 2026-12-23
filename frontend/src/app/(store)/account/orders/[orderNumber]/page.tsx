import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, CreditCard, ExternalLink, MapPin, Receipt, RotateCcw, Truck } from "lucide-react";
import { OrderActions } from "@/components/account/order-actions";
import { OrderTracker } from "@/components/account/order-tracker";
import { isActiveOrder } from "@/components/account/order-utils";
import { LogoMark } from "@/components/ui/logo";
import { StatusBadge } from "@/components/ui/misc";
import { ProductImage } from "@/components/ui/product-image";
import { Reveal } from "@/components/ui/reveal";
import { apiOrNull } from "@/lib/api";
import type { Order } from "@/lib/types";
import { cn, formatDate, formatDateTime, formatPrice, ORDER_STATUS_LABEL, titleCase } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/account/orders/[orderNumber]">): Promise<Metadata> {
  const { orderNumber } = await params;
  return { title: `Order #${decodeURIComponent(orderNumber)}` };
}

const PRINT_CSS = `
@media print {
  @page { margin: 14mm; }
  html, body { background: #fff !important; color: #111 !important; }
  body * { visibility: hidden !important; }
  [data-print-root], [data-print-root] * { visibility: visible !important; color: #111 !important; background: transparent !important; border-color: #ddd !important; box-shadow: none !important; }
  [data-print-root] { position: absolute; inset: 0 auto auto 0; width: 100%; }
  [data-print-root] .print\\:hidden { display: none !important; }
}`;

function Card({ title, icon, children, className }: { title: string; icon?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("card p-5 sm:p-6", className)}>
      <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-smoke">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  );
}

export default async function OrderDetailPage({ params }: PageProps<"/account/orders/[orderNumber]">) {
  const { orderNumber } = await params;
  const order = await apiOrNull<Order>(`/api/account/orders/${encodeURIComponent(decodeURIComponent(orderNumber))}`);
  if (!order) notFound();

  const a = order.address ?? {};
  const events = [...order.events].sort((x, y) => +new Date(y.createdAt) - +new Date(x.createdAt));
  const payment = order.payments[0];
  const paymentLabel =
    order.paymentMethod === "COD" ? "Cash on delivery" : payment?.method ? `${titleCase(payment.method)} (${titleCase(payment.provider)})` : "Card";

  return (
    <div data-print-root className="space-y-6">
      <style>{PRINT_CSS}</style>

      {/* print-only invoice heading */}
      <div className="hidden items-center justify-between border-b pb-4 print:flex">
        <div className="flex items-center gap-3">
          <LogoMark className="h-10" />
          <div>
            <p className="text-lg font-black uppercase">Supremo Nutrition</p>
            <p className="text-xs">VAT invoice</p>
          </div>
        </div>
        <div className="text-right text-xs">
          <p>Invoice for order #{order.orderNumber}</p>
          <p>Date: {formatDate(order.createdAt)}</p>
        </div>
      </div>

      {/* header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/account/orders"
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-smoke transition-colors hover:text-bone print:hidden"
          >
            <ArrowLeft className="size-3.5" /> All orders
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="h-display text-3xl sm:text-5xl">#{order.orderNumber}</h2>
            <StatusBadge status={order.status} label={ORDER_STATUS_LABEL[order.status]} />
          </div>
          <p className="mt-2 text-sm text-mist">Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <OrderActions order={order} />
      </div>

      {/* tracking */}
      <Reveal>
        <section className="card relative overflow-hidden p-5 sm:p-8 print:hidden">
          <span className="spectrum absolute inset-x-0 top-0 h-[2px] opacity-70" aria-hidden />
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="eyebrow mb-2">Order tracking</p>
              <p className="font-display text-2xl font-black uppercase">
                {order.status === "DELIVERED"
                  ? `Delivered${order.deliveredAt ? ` ${formatDate(order.deliveredAt)}` : ""}`
                  : order.status === "CANCELLED"
                    ? "Order cancelled"
                    : order.status === "RETURNED"
                      ? "Order returned"
                      : ORDER_STATUS_LABEL[order.status]}
              </p>
            </div>
            {(order.trackingNumber || order.courier || order.estimatedDelivery) && (
              <div className="grid gap-3 rounded-2xl border border-white/[0.06] bg-coal p-4 text-sm sm:grid-cols-2 md:min-w-[420px]">
                {(order.courier || order.trackingNumber) && (
                  <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-cyan/15 text-cyan">
                      <Truck className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs text-smoke">{order.courier ?? "Courier"}</p>
                      {order.trackingNumber && <p className="truncate font-mono text-sm text-bone">{order.trackingNumber}</p>}
                      {order.trackingUrl && (
                        <a
                          href={order.trackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-flame hover:text-flame-soft"
                        >
                          Track with courier <ExternalLink className="size-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
                {order.estimatedDelivery && isActiveOrder(order) && (
                  <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sun/15 text-sun">
                      <CalendarClock className="size-4" />
                    </span>
                    <div>
                      <p className="text-xs text-smoke">Estimated delivery</p>
                      <p className="text-sm font-semibold text-bone">
                        {formatDate(order.estimatedDelivery, { weekday: "short", day: "numeric", month: "short" })}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          <OrderTracker status={order.status} events={order.events} createdAt={order.createdAt} />
        </section>
      </Reveal>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          {/* items */}
          <Card title={`Items (${order.items.reduce((n, i) => n + i.quantity, 0)})`}>
            <ul className="divide-y divide-white/[0.06]">
              {order.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
                  <div className="stage relative size-20 shrink-0 overflow-hidden rounded-2xl print:size-12">
                    <ProductImage src={i.image} alt={i.name} fill sizes="80px" className="p-1.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    {i.slug ? (
                      <Link href={`/product/${i.slug}`} className="line-clamp-2 text-sm font-semibold text-bone transition-colors hover:text-flame">
                        {i.name}
                      </Link>
                    ) : (
                      <p className="line-clamp-2 text-sm font-semibold text-bone">{i.name}</p>
                    )}
                    <p className="mt-0.5 text-xs text-smoke">
                      {i.variantName && <>{i.variantName} · </>}
                      {formatPrice(i.price)} × {i.quantity}
                      {i.sku && <span className="hidden print:inline"> · {i.sku}</span>}
                    </p>
                    {i.returnedQuantity > 0 && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-berry">
                        <RotateCcw className="size-3" /> {i.returnedQuantity} returned
                      </p>
                    )}
                  </div>
                  <span className="font-display font-extrabold tabular-nums">{formatPrice(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
          </Card>

          {/* returns on this order */}
          {order.returns.length > 0 && (
            <Card title="Returns" icon={<RotateCcw className="size-3.5" />} className="print:hidden">
              <ul className="space-y-3">
                {order.returns.map((r) => (
                  <li key={r.id} className="rounded-2xl border border-white/[0.06] bg-coal p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-sm text-bone">{r.rmaNumber}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-2 text-xs text-mist">
                      {r.items.map((it) => `${it.quantity} × ${it.name}`).join(", ")}
                    </p>
                    <p className="mt-1 text-xs text-smoke">
                      {r.reason} · requested {formatDate(r.createdAt)} · refund {formatPrice(r.refundAmount)}
                    </p>
                    {r.adminNote && <p className="mt-2 rounded-xl bg-white/[0.03] px-3 py-2 text-xs text-mist">“{r.adminNote}”</p>}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* timeline */}
          {events.length > 0 && (
            <Card title="Order timeline" className="print:hidden">
              <ol className="relative space-y-6 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-white/[0.08]">
                {events.map((e, idx) => (
                  <li key={e.id} className="relative pl-8">
                    <span
                      className={cn(
                        "absolute left-0 top-1 size-[15px] rounded-full border-[3px] border-graphite",
                        idx === 0 ? "bg-flame shadow-[0_0_0_4px_rgba(255,91,31,.18)]" : "bg-steel",
                      )}
                    />
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                      <p className={cn("text-sm font-semibold", idx === 0 ? "text-bone" : "text-mist")}>{e.title}</p>
                      <time dateTime={e.createdAt} className="text-[11px] text-smoke">
                        {formatDateTime(e.createdAt)}
                      </time>
                    </div>
                    {e.note && <p className="mt-1 text-xs leading-relaxed text-smoke">{e.note}</p>}
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {/* totals */}
          <Card title="Summary" icon={<Receipt className="size-3.5" />}>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-mist">Subtotal</dt>
                <dd className="tabular-nums">{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-mist">
                    Discount
                    {order.couponCode && (
                      <span className="ml-2 rounded-md bg-volt/15 px-1.5 py-0.5 font-mono text-[11px] text-volt">{order.couponCode}</span>
                    )}
                  </dt>
                  <dd className="tabular-nums text-volt">−{formatPrice(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-mist">Shipping{order.shippingMethod ? ` · ${order.shippingMethod}` : ""}</dt>
                <dd className="tabular-nums">{order.shipping ? formatPrice(order.shipping) : "Free"}</dd>
              </div>
              {order.codFee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-mist">Cash on delivery fee</dt>
                  <dd className="tabular-nums">{formatPrice(order.codFee)}</dd>
                </div>
              )}
              <div className="mt-3 flex items-baseline justify-between border-t border-white/[0.06] pt-4">
                <dt className="font-bold text-bone">Total</dt>
                <dd className="font-display text-2xl font-black tabular-nums">{formatPrice(order.total)}</dd>
              </div>
              <p className="text-right text-xs text-smoke">Includes VAT of {formatPrice(order.tax)}</p>
              {order.refundedAmount > 0 && (
                <div className="mt-2 flex justify-between rounded-xl bg-success/10 px-3 py-2 text-success">
                  <dt className="font-semibold">Refunded</dt>
                  <dd className="tabular-nums font-bold">{formatPrice(order.refundedAmount)}</dd>
                </div>
              )}
            </dl>
          </Card>

          <Card title="Delivery address" icon={<MapPin className="size-3.5" />}>
            <address className="text-sm not-italic leading-relaxed text-mist">
              <span className="font-semibold text-bone">{a.fullName}</span>
              <br />
              {a.line1}
              {a.line2 && (
                <>
                  <br />
                  {a.line2}
                </>
              )}
              <br />
              {[a.city, a.state].filter(Boolean).join(", ")}
              <br />
              {a.postalCode}
              {a.country ? `, ${a.country}` : ""}
              {a.phone && (
                <>
                  <br />
                  <span className="text-smoke">{a.phone}</span>
                </>
              )}
            </address>
          </Card>

          <Card title="Payment" icon={<CreditCard className="size-3.5" />}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-mist">{paymentLabel}</span>
              <StatusBadge status={order.paymentStatus} />
            </div>
            {order.refunds.length > 0 && (
              <ul className="mt-4 space-y-2 border-t border-white/[0.06] pt-4 text-xs">
                {order.refunds.map((r) => (
                  <li key={r.id} className="flex justify-between gap-3 text-smoke">
                    <span>
                      Refund · {formatDate(r.createdAt)}
                      {r.reason ? ` · ${r.reason}` : ""}
                    </span>
                    <span className="tabular-nums text-mist">{formatPrice(r.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <p className="px-1 text-xs leading-relaxed text-smoke print:hidden">
            Questions about this order?{" "}
            <Link href="/contact" className="font-semibold text-mist underline underline-offset-4 hover:text-bone">
              Contact us
            </Link>{" "}
            quoting #{order.orderNumber}.
          </p>
        </div>
      </div>
    </div>
  );
}
