import Link from "next/link";
import { Mail } from "lucide-react";
import { EmptyRow, PageHeader, rowClass, TableWrap, Td, Th } from "@/components/admin/ui";
import { Pagination, Toolbar, UrlSearch } from "@/components/admin/url-controls";
import { StatusBadge } from "@/components/ui/misc";
import { pageNum, relativeTime, sp } from "@/lib/admin";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { Customer, PageOf } from "@/lib/types";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  await requireAdmin("customers");
  const params = await searchParams;
  const data = await api<PageOf<Customer>>("/api/admin/customers", { query: { q: sp(params.q), page: pageNum(params.page), pageSize: 25 } });
  return (
    <div>
      <PageHeader eyebrow="Sales" title="Customers" description="Everyone who has an account with Supremo." />
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <Toolbar>
          <p className="text-[13px] text-smoke">
            <span className="font-semibold tabular-nums text-bone">{data.total}</span> customers
          </p>
          <UrlSearch placeholder="Search name, email or phone…" className="sm:ml-auto sm:w-80" />
        </Toolbar>
        <TableWrap>
          <thead>
            <tr>
              <Th>Customer</Th>
              <Th align="right">Orders</Th>
              <Th align="right">Total spent</Th>
              <Th>Joined</Th>
              <Th>Last login</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((c) => (
              <tr key={c.id} className={rowClass}>
                <Td>
                  <Link href={`/admin/customers/${c.id}`} className="flex items-center gap-3">
                    <Avatar name={c.name} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold group-hover:text-flame">{c.name}</span>
                      <span className="flex items-center gap-1.5 truncate text-[12px] text-smoke">
                        {c.email}
                        {c.marketingOptIn && <Mail className="size-3 text-cyan" aria-label="Subscribed to marketing" />}
                      </span>
                    </span>
                  </Link>
                </Td>
                <Td align="right">{c.orderCount}</Td>
                <Td align="right" className="font-semibold">{formatPrice(c.totalSpent)}</Td>
                <Td className="whitespace-nowrap text-mist">{formatDate(c.createdAt)}</Td>
                <Td className="whitespace-nowrap text-mist">{relativeTime(c.lastLoginAt)}</Td>
                <Td>
                  <StatusBadge status={c.isActive ? "DELIVERED" : "CANCELLED"} label={c.isActive ? "Active" : "Disabled"} />
                </Td>
              </tr>
            ))}
            {!data.items.length && <EmptyRow colSpan={6} title="No customers found" />}
          </tbody>
        </TableWrap>
        <Pagination page={data.page} pageSize={data.pageSize} total={data.total} />
      </div>
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-xl text-[13px] font-black text-night" style={{ background: `oklch(0.78 0.13 ${hue})` }}>
      {initials}
    </span>
  );
}
