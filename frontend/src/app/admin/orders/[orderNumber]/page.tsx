import Link from "next/link";
import { notFound } from "next/navigation";
import { CreditCard, ExternalLink, Mail, Phone, RotateCcw, User } from "lucide-react";
import { AddNote, FulfilmentPanel, RefundButton } from "@/components/admin/order-actions";
import { AdminThumb } from "@/components/admin/thumb";
import { AddressBlock, KeyVal, PageHeader, Panel } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/misc";
import { apiOrNull } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/session";
import type { Order } from "@/lib/types";
import { cn, formatDateTime, formatPrice, ORDER_STATUS_LABEL, titleCase } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/admin/orders/[orderNumber]">) {
  const { orderNumber } = await params;
  return { title: `Order ${decodeURIComponent(orderNumber)}` };
}

export default async function OrderDetailPage({ params }: PageProps<"/admin/orders/[orderNumber]">) {
  const session = await requireAdmin("orders");
  const { orderNumber } = await params;
  const o = await apiOrNull<Order>(`/api/admin/orders/${encodeURIComponent(decodeURIComponent(orderNumber))}`);
  if (!o) notFound();
  const canRefund = can(session, "payments");
  const refundable = o.total - o.refundedAmount;
  const units = o.items.reduce((a, i) => a + i.quantity, 0);
  const events = [...o.events].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        eyebrow={`Placed ${formatDateTime(o.createdAt)}`}
        title={<span className="font-mono tracking-tight">{o.orderNumber}</span>}
        actions={
          <>
            <StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} className="!px-3 !py-1.5" />
            <StatusBadge status={o.paymentStatus} className="!px-3 !py-1.5" />
            {canRefund && refundable > 0 && ["PAID", "PARTIALLY_REFUNDED"].includes(o.paymentStatus) && (
              <RefundButton orderNumber={o.orderNumber} max={refundable} paymentMethod={o.paymentMethod} />
            )}
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <Panel title={`Items · ${units}`} bodyClassName="p-0">
            <ul className="divide-y divide-white/[0.05]">
              {o.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 px-5 py-4">
                  <AdminThumb src={i.image} alt={i.name} size={56} />
                  <div className="min-w-0 flex-1">
                    {i.productId ? (
                      <Link href={`/admin/products/${i.productId}`} className="font-semibold hover:text-flame">
                        {i.name}
                      </Link>
                    ) : (
                      <p className="font-semibold">{i.name}</p>
                    )}
                    <p className="text-[12.5px] text-smoke">
                      {i.variantName}
                      {i.sku && <span className="ml-2 font-mono text-[11px]">{i.sku}</span>}
                    </p>
                    {i.returnedQuantity > 0 && <p className="mt-1 text-[11.5px] font-semibold text-berry">{i.returnedQuantity} returned</p>}
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-[12.5px] text-smoke">
                      {formatPrice(i.price)} × {i.quantity}
                    </p>
                    <p className="font-semibold">{formatPrice(i.price * i.quantity)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-white/[0.06] bg-coal/40 px-5 py-4">
              <div className="ml-auto max-w-xs tabular-nums">
                <KeyVal label="Subtotal">{formatPrice(o.subtotal)}</KeyVal>
                {o.discount > 0 && (
                  <KeyVal label={`Discount${o.couponCode ? ` (${o.couponCode})` : ""}`}>
                    <span className="text-volt">−{formatPrice(o.discount)}</span>
                  </KeyVal>
                )}
                <KeyVal label={`Shipping${o.shippingMethod ? ` · ${o.shippingMethod}` : ""}`}>{o.shipping ? formatPrice(o.shipping) : "Free"}</KeyVal>
                {o.codFee > 0 && <KeyVal label="COD fee">{formatPrice(o.codFee)}</KeyVal>}
                <KeyVal label="VAT included" className="text-[12px]">
                  <span className="text-smoke">{formatPrice(o.tax)}</span>
                </KeyVal>
                <div className="mt-2 flex items-baseline justify-between border-t border-white/[0.08] pt-3">
                  <span className="font-semibold">Total</span>
                  <span className="font-display text-2xl font-extrabold">{formatPrice(o.total)}</span>
                </div>
                {o.refundedAmount > 0 && (
                  <>
                    <KeyVal label="Refunded">
                      <span className="text-danger">−{formatPrice(o.refundedAmount)}</span>
                    </KeyVal>
                    <KeyVal label="Net">{formatPrice(o.total - o.refundedAmount)}</KeyVal>
                  </>
                )}
              </div>
            </div>
          </Panel>

          <Panel title="Payments & refunds" bodyClassName="space-y-3">
            {o.payments.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/[0.06] bg-coal/50 p-4">
                <span className="grid size-10 place-items-center rounded-xl bg-cyan/10 text-cyan">
                  <CreditCard className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold capitalize">
                    {p.provider} {p.method && <span className="font-normal text-smoke">· {p.method}</span>}
                  </p>
                  <p className="truncate font-mono text-[11px] text-smoke">{p.providerPaymentId ?? p.providerOrderId ?? p.id}</p>
                  {p.error && <p className="mt-1 text-[12px] text-danger">{p.error}</p>}
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums">{formatPrice(p.amount)}</p>
                  <StatusBadge status={p.status} className="mt-1" />
                </div>
              </div>
            ))}
            {o.refunds.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-danger/15 bg-danger/[0.04] p-4">
                <span className="grid size-10 place-items-center rounded-xl bg-danger/10 text-danger">
                  <RotateCcw className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">Refund · {titleCase(r.method)}</p>
                  <p className="text-[12px] text-smoke">
                    {r.reason ?? "No reason given"} · {r.createdBy ?? "system"} · {formatDateTime(r.createdAt)}
                  </p>
                  {r.providerRef && <p className="font-mono text-[11px] text-smoke">{r.providerRef}</p>}
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums text-danger">−{formatPrice(r.amount)}</p>
                  <StatusBadge status={r.status} className="mt-1" />
                </div>
              </div>
            ))}
            {!o.payments.length && !o.refunds.length && <p className="text-[13px] text-smoke">No payment records.</p>}
          </Panel>

          <Panel title="Timeline" description="All events, including internal notes">
            <AddNote orderNumber={o.orderNumber} />
            <ol className="relative mt-6 space-y-5 border-l border-white/10 pl-6">
              {events.map((e, idx) => (
                <li key={e.id} className="relative">
                  <span
                    className={cn(
                      "absolute -left-[31px] top-1 size-[13px] rounded-full border-[3px] border-graphite",
                      idx === 0 ? "bg-flame shadow-[0_0_0_4px_rgba(255,91,31,.15)]" : e.public ? "bg-mist" : "bg-steel",
                    )}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{e.title}</p>
                    {!e.public && <span className="rounded-md bg-sun/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sun">Internal</span>}
                    <StatusBadge status={e.status} label={ORDER_STATUS_LABEL[e.status] ?? titleCase(e.status)} className="!py-0.5 !text-[10px]" />
                  </div>
                  {e.note && <p className="mt-1 whitespace-pre-line text-[13px] text-mist">{e.note}</p>}
                  <p className="mt-1 font-mono text-[10.5px] text-smoke">
                    {formatDateTime(e.createdAt)} · {e.actor}
                  </p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <aside className="space-y-6">
          <FulfilmentPanel order={o} />

          <Panel title="Customer">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-iron text-mist">
                <User className="size-5" />
              </span>
              <div className="min-w-0">
                {o.customer ? (
                  <Link href={`/admin/customers/${o.customer.id}`} className="font-semibold hover:text-flame">
                    {o.customer.name}
                  </Link>
                ) : (
                  <p className="font-semibold">{o.address?.fullName}</p>
                )}
                <p className="truncate text-[12.5px] text-smoke">{o.email}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`mailto:${o.email}?subject=${encodeURIComponent(`Your Supremo order ${o.orderNumber}`)}`} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[12px] font-semibold text-mist hover:text-bone">
                <Mail className="size-3.5" /> Email
              </a>
              {(o.customer?.phone ?? o.address?.phone) && (
                <a href={`tel:${o.customer?.phone ?? o.address?.phone}`} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[12px] font-semibold text-mist hover:text-bone">
                  <Phone className="size-3.5" /> {o.customer?.phone ?? o.address?.phone}
                </a>
              )}
            </div>
            {o.notes && (
              <div className="mt-4 rounded-xl border border-sun/20 bg-sun/[0.06] p-3 text-[13px] text-mist">
                <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-sun">Customer note</p>
                {o.notes}
              </div>
            )}
          </Panel>

          <Panel title="Shipping address">
            <AddressBlock address={o.address} />
            <div className="mt-4 border-t border-white/[0.05] pt-3">
              <KeyVal label="Method">{o.shippingMethod ?? "—"}</KeyVal>
              <KeyVal label="Payment">{o.paymentMethod === "COD" ? "Cash on delivery" : "Card / online"}</KeyVal>
              {o.estimatedDelivery && <KeyVal label="Est. delivery">{new Date(o.estimatedDelivery).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</KeyVal>}
              {o.deliveredAt && <KeyVal label="Delivered">{formatDateTime(o.deliveredAt)}</KeyVal>}
              {o.trackingUrl && (
                <a href={o.trackingUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-flame hover:underline">
                  Track parcel <ExternalLink className="size-3" />
                </a>
              )}
            </div>
          </Panel>

          {o.returns.length > 0 && (
            <Panel title="Returns">
              <ul className="space-y-2">
                {o.returns.map((r) => (
                  <li key={r.id}>
                    <Link href={`/admin/returns?open=${r.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-coal/50 p-3 hover:border-white/15">
                      <span>
                        <span className="block font-mono text-[12.5px] font-semibold">{r.rmaNumber}</span>
                        <span className="text-[12px] text-smoke">{r.reason}</span>
                      </span>
                      <StatusBadge status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </aside>
      </div>
    </div>
  );
}
