import Link from "next/link";
import { Download } from "lucide-react";
import { PageHeader, EmptyRow, rowClass, TableWrap, Td, Th } from "@/components/admin/ui";
import { Pagination, Toolbar, UrlDateRange, UrlSearch, UrlSelect, UrlTabs } from "@/components/admin/url-controls";
import { StatusBadge } from "@/components/ui/misc";
import { pageNum, sp } from "@/lib/admin";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { Order, PageOf } from "@/lib/types";
import { formatDate, formatPrice, ORDER_STATUS_LABEL, titleCase } from "@/lib/utils";

export const metadata = { title: "Orders" };

const PAGE_SIZE = 20;
const TABS = [
  { value: "", label: "All" },
  { value: "PENDING,CONFIRMED,PROCESSING", label: "To fulfil" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SHIPPED,OUT_FOR_DELIVERY", label: "In transit" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "RETURNED", label: "Returned" },
];

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin("orders");
  const params = await searchParams;
  const page = pageNum(params.page);
  const q = sp(params.q);
  const status = sp(params.status);
  const from = sp(params.from);
  const to = sp(params.to);
  const payment = sp(params.payment);
  const filters = { q, payment, from: from ? `${from}T00:00:00` : undefined, to: to ? `${to}T23:59:59` : undefined };

  const [data, ...counts] = await Promise.all([
    api<PageOf<Order>>("/api/admin/orders", { query: { ...filters, status, page, pageSize: PAGE_SIZE } }),
    ...TABS.map((t) => api<PageOf<Order>>("/api/admin/orders", { query: { ...filters, status: t.value, pageSize: 1 } }).then((r) => r.total)),
  ]);
  const exportHref = `/admin/orders/export?${new URLSearchParams(Object.entries({ status: status ?? "", q: q ?? "", payment: payment ?? "", from: filters.from ?? "", to: filters.to ?? "" }).filter(([, v]) => v)).toString()}`;

  return (
    <div>
      <PageHeader
        eyebrow="Sales"
        title="Orders"
        description="Fulfil, ship and manage every order."
        actions={
          <a
            href={exportHref}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 px-4 text-[11px] font-bold uppercase tracking-[0.08em] text-bone transition-colors hover:border-white/40 hover:bg-white/5"
          >
            <Download className="size-3.5" /> Export CSV
          </a>
        }
      />
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <Toolbar className="sm:flex-col sm:items-stretch">
          <UrlTabs param="status" tabs={TABS.map((t, i) => ({ ...t, count: counts[i] }))} />
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <UrlSearch placeholder="Order #, customer, email or tracking…" className="lg:w-96" />
            <div className="flex flex-wrap items-center gap-3 lg:ml-auto">
              <UrlSelect
                param="payment"
                placeholder="Any payment status"
                options={["PENDING", "PAID", "FAILED", "PARTIALLY_REFUNDED", "REFUNDED", "VOID"].map((v) => ({ value: v, label: titleCase(v) }))}
              />
              <UrlDateRange />
            </div>
          </div>
        </Toolbar>
        <TableWrap>
          <thead>
            <tr>
              <Th>Order</Th>
              <Th>Date</Th>
              <Th>Customer</Th>
              <Th>Items</Th>
              <Th>Payment</Th>
              <Th>Status</Th>
              <Th align="right">Total</Th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((o) => {
              const units = o.items.reduce((a, i) => a + i.quantity, 0);
              return (
                <tr key={o.id} className={rowClass}>
                  <Td>
                    <Link href={`/admin/orders/${o.orderNumber}`} className="font-mono text-[12.5px] font-semibold text-bone hover:text-flame">
                      {o.orderNumber}
                    </Link>
                    {o.trackingNumber && <p className="font-mono text-[10.5px] text-smoke">{o.courier} · {o.trackingNumber}</p>}
                  </Td>
                  <Td className="whitespace-nowrap text-mist">
                    {formatDate(o.createdAt)}
                    <p className="text-[11px] text-smoke">{new Date(o.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
                  </Td>
                  <Td>
                    {o.customer ? (
                      <Link href={`/admin/customers/${o.customer.id}`} className="block max-w-[220px] truncate font-semibold hover:text-flame">
                        {o.customer.name}
                      </Link>
                    ) : (
                      <span className="font-semibold">{o.address?.fullName}</span>
                    )}
                    <p className="max-w-[220px] truncate text-[11.5px] text-smoke">{o.email}</p>
                  </Td>
                  <Td className="text-mist">
                    {units} item{units === 1 ? "" : "s"}
                    <p className="max-w-[200px] truncate text-[11.5px] text-smoke">{o.items.map((i) => i.name).join(", ")}</p>
                  </Td>
                  <Td>
                    <StatusBadge status={o.paymentStatus} />
                    <p className="mt-1 text-[11px] text-smoke">{o.paymentMethod === "COD" ? "Cash on delivery" : "Card"}</p>
                  </Td>
                  <Td>
                    <StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />
                  </Td>
                  <Td align="right">
                    <span className="font-semibold">{formatPrice(o.total)}</span>
                    {o.refundedAmount > 0 && <p className="text-[11px] text-smoke">−{formatPrice(o.refundedAmount)} refunded</p>}
                  </Td>
                </tr>
              );
            })}
            {!data.items.length && <EmptyRow colSpan={7} title="No orders found" body="Try changing the filters." />}
          </tbody>
        </TableWrap>
        <Pagination page={data.page} pageSize={data.pageSize} total={data.total} />
      </div>
    </div>
  );
}
