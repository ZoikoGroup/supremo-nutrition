import Link from "next/link";
import { AlertTriangle, ArrowRight, Boxes, MessageSquare, RotateCcw, Timer } from "lucide-react";
import { BarList, Donut, KpiCard, RevenueChart, SERIES, SplitBar } from "@/components/admin/charts";
import { ADMIN_NAV, hasPerm } from "@/components/admin/nav";
import { AdminThumb } from "@/components/admin/thumb";
import { PageHeader, Panel, rowClass, TableWrap, Td, Th, EmptyRow } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/misc";
import { delta, hrefWith, sp } from "@/lib/admin";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/session";
import type { Stats } from "@/lib/types";
import { cn, formatDateTime, formatPrice, ORDER_STATUS_LABEL } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

const PERIODS = [7, 30, 90];
const STATUS_COLORS: Record<string, string> = {
  PENDING: SERIES[2],
  CONFIRMED: SERIES[1],
  PROCESSING: SERIES[5],
  SHIPPED: SERIES[3],
  OUT_FOR_DELIVERY: SERIES[0],
  DELIVERED: SERIES[4],
  CANCELLED: "#6b6b78",
  RETURNED: "#45454f",
};

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const session = await requireAdmin();
  if (!can(session, "dashboard")) return <Welcome perms={session.perms} name={session.name} />;

  const params = await searchParams;
  const days = PERIODS.includes(Number(sp(params.days))) ? Number(sp(params.days)) : 30;
  const s = await api<Stats>("/api/admin/stats", { query: { days } });

  const sparkRev = s.revenueByDay.map((d) => d.revenue);
  const sparkOrd = s.revenueByDay.map((d) => d.orders);
  const statusData = Object.entries(s.statusBreakdown)
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({ key, value, label: ORDER_STATUS_LABEL[key] ?? key }));
  const payData = Object.entries(s.paymentBreakdown).map(([key, value]) => ({
    key,
    value,
    label: key === "COD" ? "Cash on delivery" : key === "ONLINE" ? "Card / online" : key,
  }));
  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  })();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={
          <>
            {greeting}, <span className="spectrum-text">{session.name.split(" ")[0]}</span>
          </>
        }
        description={`Here's how Supremo is performing over the last ${days} days.`}
        actions={
          <div className="inline-flex rounded-xl border border-white/10 bg-coal p-1">
            {PERIODS.map((p) => (
              <Link
                key={p}
                href={hrefWith("/admin", {}, { days: p === 30 ? null : p })}
                className={cn(
                  "rounded-lg px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors",
                  p === days ? "bg-bone text-night" : "text-mist hover:text-bone",
                )}
              >
                {p}d
              </Link>
            ))}
          </div>
        }
      />

      {/* Attention strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Attention href="/admin/orders?status=PENDING,CONFIRMED,PROCESSING" icon={<Timer className="size-4" />} label="Orders to fulfil" value={s.pendingOrders} tone="text-warning bg-warning/10" />
        <Attention href="/admin/returns" icon={<RotateCcw className="size-4" />} label="Open returns" value={s.returnsOpen} tone="text-berry bg-berry/10" />
        <Attention href="/admin/inventory?status=LOW" icon={<Boxes className="size-4" />} label="Low / out of stock" value={s.lowStock.length} tone="text-danger bg-danger/10" />
        <Attention href="/admin/messages" icon={<MessageSquare className="size-4" />} label="New messages" value={s.newMessages} tone="text-cyan bg-cyan/10" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard index={0} label="Net revenue" value={s.revenue} format="money" delta={delta(s.revenue, s.revenuePrev)} hint="vs prev." spark={sparkRev} accent={SERIES[0]} />
        <KpiCard index={1} label="Orders" value={s.orders} delta={delta(s.orders, s.ordersPrev)} hint="vs prev." spark={sparkOrd} accent={SERIES[1]} />
        <KpiCard index={2} label="Avg. order value" value={s.avgOrderValue} format="money" accent={SERIES[2]}
          delta={delta(s.avgOrderValue, s.ordersPrev ? Math.floor(s.revenuePrev / s.ordersPrev) : 0)} hint="vs prev." />
        <KpiCard index={3} label="Customers" value={s.customers} hint={<span className="text-volt">+{s.newCustomers} new</span>} accent={SERIES[4]} />
        <KpiCard index={4} label="Repeat rate" value={s.repeatRate} format="pct" hint="buyers with 2+ orders" accent={SERIES[5]} />
        <KpiCard index={5} label="Pending orders" value={s.pendingOrders} hint="awaiting dispatch" accent={SERIES[2]} />
        <KpiCard index={6} label="Open returns" value={s.returnsOpen} hint="in progress" accent={SERIES[3]} />
        <KpiCard index={7} label="Refunded" value={s.refunded} format="money" hint={`last ${days} days`} accent="#8d8d99" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Sales trend" description="Daily net revenue and orders (excl. cancelled)" className="xl:col-span-2">
          <RevenueChart data={s.revenueByDay} />
        </Panel>
        <Panel title="Order status" description={`Orders placed in the last ${days} days`}>
          <Donut data={statusData} label="Orders" colors={STATUS_COLORS} />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Sales by category">
          <BarList data={s.categorySales.map((c) => ({ label: c.name, value: c.revenue }))} />
        </Panel>
        <Panel title="Payment methods">
          <SplitBar data={payData} />
        </Panel>
        <Panel
          title="Low stock"
          actions={
            <Link href="/admin/inventory?status=LOW" className="inline-flex items-center gap-1 text-[12px] font-semibold text-flame hover:underline">
              Inventory <ArrowRight className="size-3.5" />
            </Link>
          }
          bodyClassName="p-2"
        >
          {s.lowStock.length ? (
            <ul>
              {s.lowStock.map((r) => (
                <li key={r.variantId}>
                  <Link href={`/admin/inventory?q=${encodeURIComponent(r.sku)}`} className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-white/[0.03]">
                    <AdminThumb src={r.image} alt={r.productName} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold">{r.productName}</span>
                      <span className="block truncate font-mono text-[11px] text-smoke">{r.sku} · {r.label}</span>
                    </span>
                    <span className={cn("font-display text-lg font-extrabold tabular-nums", r.stock <= 0 ? "text-danger" : "text-warning")}>{r.stock}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-3 py-6 text-center text-[13px] text-smoke">Everything is well stocked 🎉</p>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Panel title="Top products" className="xl:col-span-2" bodyClassName="p-0">
          <TableWrap className="[&_table]:min-w-[420px]">
            <thead>
              <tr>
                <Th>#</Th>
                <Th>Product</Th>
                <Th align="right">Units</Th>
                <Th align="right">Revenue</Th>
              </tr>
            </thead>
            <tbody>
              {s.topProducts.map((p, i) => (
                <tr key={p.name} className={rowClass}>
                  <Td className="w-10 font-mono text-[11px] text-smoke">{String(i + 1).padStart(2, "0")}</Td>
                  <Td>
                    {p.productId ? (
                      <Link href={`/admin/products/${p.productId}`} className="font-semibold hover:text-flame">
                        {p.name}
                      </Link>
                    ) : (
                      p.name
                    )}
                  </Td>
                  <Td align="right">{p.units}</Td>
                  <Td align="right" className="font-semibold">{formatPrice(p.revenue)}</Td>
                </tr>
              ))}
              {!s.topProducts.length && <EmptyRow colSpan={4} title="No sales yet" />}
            </tbody>
          </TableWrap>
        </Panel>
        <Panel
          title="Recent orders"
          className="xl:col-span-3"
          bodyClassName="p-0"
          actions={
            <Link href="/admin/orders" className="inline-flex items-center gap-1 text-[12px] font-semibold text-flame hover:underline">
              All orders <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          <TableWrap className="[&_table]:min-w-[560px]">
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Status</Th>
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {s.recentOrders.map((o) => (
                <tr key={o.id} className={rowClass}>
                  <Td>
                    <Link href={`/admin/orders/${o.orderNumber}`} className="font-mono text-[12.5px] font-semibold text-bone hover:text-flame">
                      {o.orderNumber}
                    </Link>
                    <p className="text-[11.5px] text-smoke">{formatDateTime(o.createdAt)}</p>
                  </Td>
                  <Td>
                    <p className="truncate font-semibold">{o.customer?.name ?? o.address?.fullName}</p>
                    <p className="truncate text-[11.5px] text-smoke">{o.email}</p>
                  </Td>
                  <Td>
                    <StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />
                  </Td>
                  <Td align="right" className="font-semibold">{formatPrice(o.total)}</Td>
                </tr>
              ))}
              {!s.recentOrders.length && <EmptyRow colSpan={4} title="No orders yet" />}
            </tbody>
          </TableWrap>
        </Panel>
      </div>
    </div>
  );
}

function Attention({ href, icon, label, value, tone }: { href: string; icon: React.ReactNode; label: string; value: number; tone: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-graphite/50 px-4 py-3 transition-all hover:-translate-y-0.5 hover:border-white/15"
    >
      <span className={cn("grid size-9 place-items-center rounded-xl", tone)}>{icon}</span>
      <span className="flex-1 text-[13px] text-mist group-hover:text-bone">{label}</span>
      <span className="font-display text-xl font-extrabold tabular-nums">{value}</span>
      <ArrowRight className="size-4 text-smoke transition-transform group-hover:translate-x-0.5 group-hover:text-bone" />
    </Link>
  );
}

function Welcome({ perms, name }: { perms: string[]; name: string }) {
  const items = ADMIN_NAV.flatMap((s) => s.items).filter((i) => i.href !== "/admin" && hasPerm(perms, i.perm));
  return (
    <div>
      <PageHeader eyebrow="Welcome" title={`Hi, ${name.split(" ")[0]}`} description="Jump into the areas your role can access." />
      {items.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((i) => {
            const Icon = i.icon;
            return (
              <Link key={i.href} href={i.href} className="group flex items-center gap-4 rounded-2xl border border-white/[0.06] bg-graphite/60 p-5 transition-all hover:-translate-y-0.5 hover:border-flame/40">
                <span className="grid size-11 place-items-center rounded-xl bg-flame/10 text-flame">
                  <Icon className="size-5" />
                </span>
                <span className="flex-1 font-display text-[15px] font-extrabold uppercase">{i.label}</span>
                <ArrowRight className="size-4 text-smoke group-hover:text-flame" />
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-5 text-warning">
          <AlertTriangle className="size-5" /> Your role has no admin permissions yet. Ask a Super Admin to update it.
        </div>
      )}
    </div>
  );
}
