import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Heart, MapPin, Package, PackageCheck, RotateCcw, ShoppingBag, UserRound, Wallet } from "lucide-react";
import { ItemThumbs, MiniProgress, isActiveOrder, itemCount } from "@/components/account/order-utils";
import { WelcomeBanner } from "@/components/account/welcome-banner";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, StatusBadge } from "@/components/ui/misc";
import { Stagger, StaggerItem } from "@/components/ui/reveal";
import { api } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { Address, Order } from "@/lib/types";
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

const QUICK = [
  { href: "/account/orders", label: "Track an order", body: "Live status & courier", icon: Package, tone: "text-flame bg-flame/15" },
  { href: "/account/returns", label: "Returns", body: "Start or follow a return", icon: RotateCcw, tone: "text-berry bg-berry/15" },
  { href: "/account/addresses", label: "Address book", body: "Faster checkout", icon: MapPin, tone: "text-cyan bg-cyan/15" },
  { href: "/wishlist", label: "Wishlist", body: "Saved for later", icon: Heart, tone: "text-sun bg-sun/15" },
  { href: "/account/profile", label: "Profile & security", body: "Details & password", icon: UserRound, tone: "text-volt bg-volt/15" },
];

export default async function AccountOverview({ searchParams }: PageProps<"/account">) {
  const [session, sp, orders, addresses] = await Promise.all([
    requireUser(),
    searchParams,
    api<Order[]>("/api/account/orders"),
    api<Address[]>("/api/account/addresses"),
  ]);
  const first = session.name.trim().split(/\s+/)[0];
  const active = orders.filter(isActiveOrder);
  const spent = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((n, o) => n + o.total - (o.refundedAmount ?? 0), 0);

  const stats = [
    { label: "Total orders", value: String(orders.length), icon: ShoppingBag, accent: "var(--color-flame)" },
    { label: "Active orders", value: String(active.length), icon: Package, accent: "var(--color-cyan)" },
    { label: "Total spent", value: formatPrice(spent), icon: Wallet, accent: "var(--color-volt)" },
    { label: "Saved addresses", value: String(addresses.length), icon: MapPin, accent: "var(--color-sun)" },
  ];

  return (
    <div className="space-y-10">
      {sp.welcome === "1" && <WelcomeBanner name={first} />}

      <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, accent }) => (
          <StaggerItem key={label}>
            <div
              className="card group relative h-full overflow-hidden p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/15 sm:p-6"
              style={{ ["--a" as string]: accent }}
            >
              <div className="absolute -right-8 -top-8 size-28 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-40" style={{ background: accent }} />
              <span className="relative mb-6 grid size-10 place-items-center rounded-xl bg-white/[0.05]" style={{ color: accent }}>
                <Icon className="size-5" />
              </span>
              <p className="relative font-display text-3xl font-black tabular-nums sm:text-4xl">{value}</p>
              <p className="relative mt-1 text-xs font-semibold uppercase tracking-wider text-smoke">{label}</p>
            </div>
          </StaggerItem>
        ))}
      </Stagger>

      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Recent activity</p>
            <h2 className="font-display text-2xl font-black uppercase sm:text-3xl">Latest orders</h2>
          </div>
          {orders.length > 0 && (
            <Link href="/account/orders" className="group inline-flex items-center gap-1 text-sm font-semibold text-flame hover:text-flame-soft">
              View all <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>

        {orders.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="size-7" />}
            title="No orders yet"
            body="Your first order is one scoop away. Explore creatine, BCAAs, vitamins and more."
            action={<ButtonLink href="/shop">Shop bestsellers</ButtonLink>}
          />
        ) : (
          <Stagger className="space-y-3">
            {orders.slice(0, 3).map((o) => (
              <StaggerItem key={o.id}>
                <Link
                  href={`/account/orders/${o.orderNumber}`}
                  className="card group flex flex-col gap-4 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/15 hover:bg-iron/60 sm:flex-row sm:items-center sm:gap-6"
                >
                  <ItemThumbs items={o.items} max={3} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span className="font-mono text-sm font-medium text-bone">#{o.orderNumber}</span>
                      <StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />
                    </div>
                    <p className="mt-1 text-xs text-smoke">
                      {formatDate(o.createdAt)} · {itemCount(o)} item{itemCount(o) === 1 ? "" : "s"}
                    </p>
                    <MiniProgress status={o.status} className="mt-3 max-w-sm" />
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <span className="font-display text-xl font-extrabold tabular-nums">{formatPrice(o.total)}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-mist transition-colors group-hover:text-flame">
                      {isActiveOrder(o) ? "Track" : "Details"} <ArrowUpRight className="size-3.5" />
                    </span>
                  </div>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>

      <section>
        <p className="eyebrow mb-2">Shortcuts</p>
        <h2 className="mb-5 font-display text-2xl font-black uppercase sm:text-3xl">Quick links</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
          {QUICK.map(({ href, label, body, icon: Icon, tone }) => (
            <Link
              key={href}
              href={href}
              className="card group relative flex flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/15"
            >
              <span className={`mb-5 grid size-10 place-items-center rounded-xl ${tone} transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6`}>
                <Icon className="size-5" />
              </span>
              <span className="text-sm font-bold text-bone">{label}</span>
              <span className="mt-0.5 text-xs text-smoke">{body}</span>
              <ArrowUpRight className="absolute right-4 top-4 size-4 text-smoke opacity-0 transition-all group-hover:opacity-100 group-hover:text-bone" />
            </Link>
          ))}
        </div>
      </section>

      {active.length === 0 && orders.length > 0 && (
        <section className="stage relative overflow-hidden rounded-3xl border border-white/[0.06] p-6 sm:p-8" style={{ ["--stage" as string]: "var(--color-volt)" }}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="grid size-12 place-items-center rounded-2xl bg-volt/15 text-volt">
                <PackageCheck className="size-6" />
              </span>
              <div>
                <p className="font-display text-xl font-black uppercase">Running low?</p>
                <p className="text-sm text-mist">Re-order your favourites in two taps from any past order.</p>
              </div>
            </div>
            <ButtonLink href="/account/orders?filter=delivered" variant="light">
              Buy again
            </ButtonLink>
          </div>
        </section>
      )}
    </div>
  );
}
