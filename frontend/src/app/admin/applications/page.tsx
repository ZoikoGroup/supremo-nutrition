import Link from "next/link";
import { EmptyRow, PageHeader, Td, Th, TableWrap, rowClass } from "@/components/admin/ui";
import { Pagination, Toolbar, UrlSearch, UrlTabs } from "@/components/admin/url-controls";
import { pageNum, sp } from "@/lib/admin";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { PageOf, PartnerApplication } from "@/lib/types";
import { STATUS_TONE, cn, formatDate } from "@/lib/utils";

export const metadata = { title: "Partner applications" };

const PAGE_SIZE = 20;

export default async function ApplicationsPage({ searchParams }: PageProps<"/admin/applications">) {
  await requireAdmin("messages");
  const params = await searchParams;
  const [data, counts] = await Promise.all([
    api<PageOf<PartnerApplication>>("/api/admin/applications", {
      query: { q: sp(params.q), status: sp(params.status), page: pageNum(params.page), pageSize: PAGE_SIZE },
    }),
    api<Record<"all" | "new" | "reviewing" | "approved" | "declined", number>>("/api/admin/applications/counts"),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Sales"
        title="Partner applications"
        description="Distributor applications from the website, with the products and quantities each business is interested in."
      />
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <Toolbar>
          <UrlTabs
            param="status"
            tabs={[
              { value: "", label: "All", count: counts.all },
              { value: "NEW", label: "New", count: counts.new },
              { value: "REVIEWING", label: "Reviewing", count: counts.reviewing },
              { value: "APPROVED", label: "Approved", count: counts.approved },
              { value: "DECLINED", label: "Declined", count: counts.declined },
            ]}
          />
          <div className="flex flex-1 justify-end">
            <UrlSearch placeholder="Company, contact, reference…" className="sm:w-72" />
          </div>
        </Toolbar>
        <TableWrap>
          <thead>
            <tr>
              <Th>Company</Th>
              <Th>Contact</Th>
              <Th>Country</Th>
              <Th align="right">Products</Th>
              <Th>Status</Th>
              <Th>Received</Th>
            </tr>
          </thead>
          <tbody>
            {data.items.length === 0 && <EmptyRow colSpan={6} title="No applications" body="Applications sent from /distributor-form appear here." />}
            {data.items.map((a) => (
              <tr key={a.id} className={rowClass}>
                <Td>
                  <Link href={`/admin/applications/${a.id}`} className="block">
                    <span className="font-semibold group-hover:text-flame">{a.companyName}</span>
                    <span className="block font-mono text-[11px] text-smoke">{a.reference} · {a.businessType}</span>
                  </Link>
                </Td>
                <Td>
                  <span className="block">{a.contactPerson}</span>
                  <span className="block text-[12px] text-smoke">{a.companyEmail}</span>
                </Td>
                <Td className="whitespace-nowrap text-mist">{a.country}</Td>
                <Td align="right">
                  {a.products.length}
                  <span className="block text-[11px] text-smoke">{a.products.reduce((s, p) => s + p.quantity, 0)} units</span>
                </Td>
                <Td>
                  <span className={cn("inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide", STATUS_TONE[a.status])}>{a.status}</span>
                </Td>
                <Td className="whitespace-nowrap text-mist">{formatDate(a.createdAt)}</Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
        <Pagination page={data.page} pageSize={data.pageSize} total={data.total} />
      </div>
    </div>
  );
}
