import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, Phone } from "lucide-react";
import { CustomerControls } from "@/components/admin/customer-controls";
import { AddressBlock, EmptyRow, KeyVal, PageHeader, Panel, rowClass, StatTile, TableWrap, Td, Th } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/misc";
import { relativeTime } from "@/lib/admin";
import { apiOrNull } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { CustomerDetail } from "@/lib/types";
import { formatDate, formatDateTime, formatPrice, ORDER_STATUS_LABEL } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/admin/customers/[id]">) {
  const { id } = await params;
  const c = await apiOrNull<CustomerDetail>(`/api/admin/customers/${encodeURIComponent(id)}`);
  return { title: c?.name ?? "Customer" };
}

export default async function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  await requireAdmin("customers");
  const { id } = await params;
  const c = await apiOrNull<CustomerDetail>(`/api/admin/customers/${encodeURIComponent(id)}`);
  if (!c) notFound();
  const valid = c.orders.filter((o) => o.status !== "CANCELLED");
  const aov = valid.length ? Math.round(c.totalSpent / valid.length) : 0;
  const last = c.orders[0];
  return (
    <div>
      <PageHeader
        back={{ href: "/admin/customers", label: "Customers" }}
        eyebrow={`Customer since ${formatDate(c.createdAt)}`}
        title={c.name}
        actions={<StatusBadge status={c.isActive ? "DELIVERED" : "CANCELLED"} label={c.isActive ? "Active" : "Disabled"} className="!px-3 !py-1.5" />}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile label="Lifetime value" value={formatPrice(c.totalSpent)} tone="flame" hint="net of refunds" />
        <StatTile label="Orders" value={c.orderCount} hint={`${c.orders.length - valid.length} cancelled`} />
        <StatTile label="Avg. order" value={formatPrice(aov)} />
        <StatTile label="Last order" value={last ? formatDate(last.createdAt, { day: "numeric", month: "short" }) : "—"} hint={last ? relativeTime(last.createdAt) : "No orders yet"} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel title="Order history" bodyClassName="p-0" className="min-w-0 self-start">
          <TableWrap className="[&_table]:min-w-[560px]">
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Date</Th>
                <Th>Status</Th>
                <Th>Payment</Th>
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {c.orders.map((o) => (
                <tr key={o.id} className={rowClass}>
                  <Td>
                    <Link href={`/admin/orders/${o.orderNumber}`} className="font-mono text-[12.5px] font-semibold hover:text-flame">
                      {o.orderNumber}
                    </Link>
                    <p className="text-[11.5px] text-smoke">{o.items.reduce((a, i) => a + i.quantity, 0)} items</p>
                  </Td>
                  <Td className="whitespace-nowrap text-mist">{formatDateTime(o.createdAt)}</Td>
                  <Td>
                    <StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />
                  </Td>
                  <Td>
                    <StatusBadge status={o.paymentStatus} />
                  </Td>
                  <Td align="right" className="font-semibold">{formatPrice(o.total)}</Td>
                </tr>
              ))}
              {!c.orders.length && <EmptyRow colSpan={5} title="No orders yet" />}
            </tbody>
          </TableWrap>
        </Panel>
        <aside className="space-y-6">
          <Panel title="Profile">
            <KeyVal label="Email">
              <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 hover:text-flame">
                <Mail className="size-3.5" /> {c.email}
              </a>
            </KeyVal>
            <KeyVal label="Phone">
              {c.phone ? (
                <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 hover:text-flame">
                  <Phone className="size-3.5" /> {c.phone}
                </a>
              ) : (
                "—"
              )}
            </KeyVal>
            <KeyVal label="Marketing">{c.marketingOptIn ? <span className="text-success">Subscribed</span> : "Not subscribed"}</KeyVal>
            <KeyVal label="Joined">{formatDateTime(c.createdAt)}</KeyVal>
            <KeyVal label="Last login">{c.lastLoginAt ? formatDateTime(c.lastLoginAt) : "Never"}</KeyVal>
          </Panel>
          <CustomerControls id={c.id} isActive={c.isActive} notes={c.notes ?? ""} />
          <Panel title={`Addresses · ${c.addresses.length}`}>
            {c.addresses.length ? (
              <ul className="space-y-3">
                {c.addresses.map((a) => (
                  <li key={a.id} className="rounded-xl border border-white/[0.06] bg-coal/50 p-3">
                    <div className="mb-1 flex gap-2">
                      {a.label && <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[10.5px] font-semibold uppercase text-mist">{a.label}</span>}
                      {a.isDefault && <span className="rounded-md bg-flame/15 px-1.5 py-0.5 text-[10.5px] font-semibold uppercase text-flame">Default</span>}
                    </div>
                    <AddressBlock address={a as unknown as Record<string, string | null>} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-smoke">No saved addresses.</p>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
