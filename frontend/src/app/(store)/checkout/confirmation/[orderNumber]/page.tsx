import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarClock, Mail, MapPin, Package } from "lucide-react";
import { Celebrate } from "@/components/checkout/celebrate";
import { ButtonLink } from "@/components/ui/button";
import { ProductImage } from "@/components/ui/product-image";
import { Reveal } from "@/components/ui/reveal";
import { apiOrNull } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { Order } from "@/lib/types";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

export default async function ConfirmationPage({ params }: PageProps<"/checkout/confirmation/[orderNumber]">) {
  const { orderNumber } = await params;
  await requireUser(`/checkout/confirmation/${orderNumber}`);
  const order = await apiOrNull<Order>(`/api/account/orders/${encodeURIComponent(orderNumber)}`);
  if (!order) notFound();

  const first = order.address.fullName?.split(" ")[0] ?? "";
  const a = order.address;

  return (
    <div className="relative overflow-hidden pb-24">
      <Celebrate />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-50" style={{ background: "radial-gradient(50% 60% at 50% 0%, rgba(126,224,58,.25), transparent 70%)" }} />
      <div className="container-x relative max-w-3xl pt-16 text-center sm:pt-24">
        <Reveal>
          <div className="mx-auto grid size-20 place-items-center rounded-full bg-volt/15 ring-1 ring-volt/40">
            <svg viewBox="0 0 24 24" className="size-10 text-volt" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" className="animate-[draw_0.7s_0.3s_ease-out_both]" style={{ strokeDasharray: 24, strokeDashoffset: 24 }} />
            </svg>
          </div>
          <p className="eyebrow mt-8">Order #{order.orderNumber}</p>
          <h1 className="h-display mt-4 text-4xl sm:text-6xl">
            {first ? `Thank you, ${first}.` : "Thank you."}
            <span className="spectrum-text block">Your order is in.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-lg text-mist">
            We&apos;ve emailed a confirmation to <b className="text-bone">{order.email}</b>. You&apos;ll get another update as soon as it ships.
          </p>
        </Reveal>

        <Reveal delay={0.15}>
          <div className="mt-12 grid gap-3 text-left sm:grid-cols-3">
            <Info icon={<CalendarClock className="size-4" />} label="Estimated delivery" value={order.estimatedDelivery ? formatDate(order.estimatedDelivery) : "3–5 working days"} />
            <Info icon={<Package className="size-4" />} label="Payment" value={order.paymentMethod === "COD" ? "Pay on delivery" : order.paymentStatus === "PAID" ? "Paid" : order.paymentStatus.toLowerCase()} />
            <Info icon={<Mail className="size-4" />} label="Delivery" value={order.shippingMethod ?? "Standard"} />
          </div>
        </Reveal>

        <Reveal delay={0.25}>
          <div className="card mt-6 p-6 text-left">
            <ul className="divide-y divide-white/[0.06]">
              {order.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 py-3">
                  <div className="stage relative size-14 shrink-0 overflow-hidden rounded-xl">
                    <ProductImage src={i.image} alt={i.name} fill sizes="56px" className="object-contain p-1" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{i.name}</p>
                    <p className="text-xs text-smoke">{i.variantName} · Qty {i.quantity}</p>
                  </div>
                  <span className="tabular-nums">{formatPrice(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-white/10 pt-4 text-sm">
              <Row label="Subtotal" value={formatPrice(order.subtotal)} />
              {order.discount > 0 && <Row label={`Discount${order.couponCode ? ` (${order.couponCode})` : ""}`} value={`−${formatPrice(order.discount)}`} />}
              <Row label="Delivery" value={order.shipping ? formatPrice(order.shipping) : "Free"} />
              {order.codFee > 0 && <Row label="Cash on delivery fee" value={formatPrice(order.codFee)} />}
              <div className="flex justify-between pt-2 font-display text-xl font-black"><dt>Total</dt><dd className="tabular-nums">{formatPrice(order.total)}</dd></div>
              <p className="text-right text-xs text-smoke">Includes {formatPrice(order.tax)} VAT</p>
            </dl>
            <p className="mt-6 flex gap-2 border-t border-white/10 pt-4 text-sm text-mist">
              <MapPin className="mt-0.5 size-4 shrink-0" />
              {[a.fullName, a.line1, a.line2, a.city, a.postalCode, a.country].filter(Boolean).join(", ")}
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.35}>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <ButtonLink href={`/account/orders/${order.orderNumber}`} size="lg">Track your order</ButtonLink>
            <ButtonLink href="/shop" variant="outline" size="lg">Keep shopping</ButtonLink>
          </div>
        </Reveal>
      </div>
    </div>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-smoke">{icon} {label}</p>
      <p className="mt-2 font-semibold first-letter:uppercase">{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-mist"><dt>{label}</dt><dd className="tabular-nums text-bone">{value}</dd></div>
  );
}
