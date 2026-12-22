import Link from "next/link";
import { CircleDollarSign, CreditCard, RotateCcw, XCircle } from "lucide-react";
import { EmptyRow, Mono, PageHeader, rowClass, StatTile, TableWrap, Td, Th } from "@/components/admin/ui";
import { Pagination, Toolbar, UrlSearch, UrlSelect, UrlTabs } from "@/components/admin/url-controls";
import { StatusBadge } from "@/components/ui/misc";
import { pageNum, sp } from "@/lib/admin";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { PageOf, Payment, Refund } from "@/lib/types";
import { formatDateTime, formatPrice, titleCase } from "@/lib/utils";

export const metadata = { title: "Payments" };

export default async function PaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  await requireAdmin("payments");
  const params = await searchParams;
  const view = sp(params.view) === "refunds" ? "refunds" : "payments";
  const page = pageNum(params.page);
  const [data, refunds, captured, failed] = await Promise.all([
    api<PageOf<Payment>>("/api/admin/payments", {
      query: { status: sp(params.status), provider: sp(params.provider), q: sp(params.q), page, pageSize: 25 },
    }),
    api<Refund[]>("/api/admin/refunds"),
    api<PageOf<Payment>>("/api/admin/payments", { query: { status: "CAPTURED", pageSize: 100 } }),
    api<PageOf<Payment>>("/api/admin/payments", { query: { status: "FAILED", pageSize: 1 } }),
  ]);
  const capturedSum = captured.items.reduce((a, p) => a + p.amount, 0);
  const refundedSum = refunds.reduce((a, r) => a + r.amount, 0);

  return (
    <div>
      <PageHeader eyebrow="Sales" title="Payments" description="Every transaction and refund across Stripe, demo gateway and cash on delivery." />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile label="Captured" value={captured.total} hint={`${formatPrice(capturedSum)}${captured.total > 100 ? " (latest 100)" : ""}`} tone="success" icon={<CircleDollarSign className="size-4" />} />
        <StatTile label="Transactions" value={data.total} hint="matching filters" icon={<CreditCard className="size-4" />} />
        <StatTile label="Failed" value={failed.total} tone="danger" hint="declined or errored" icon={<XCircle className="size-4" />} />
        <StatTile label="Refunded" value={formatPrice(refundedSum)} tone="warning" hint={`${refunds.length} refunds`} icon={<RotateCcw className="size-4" />} />
      </div>
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <Toolbar>
          <UrlTabs
            param="view"
            tabs={[
              { value: "", label: "Transactions", count: data.total },
              { value: "refunds", label: "Refunds", count: refunds.length },
            ]}
          />
          {view === "payments" && (
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:justify-end">
              <UrlSelect param="status" placeholder="Any status" options={["CREATED", "CAPTURED", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED", "VOID", "PENDING"].map((v) => ({ value: v, label: titleCase(v) }))} />
              <UrlSelect param="provider" placeholder="Any provider" options={[{ value: "stripe", label: "Stripe" }, { value: "demo", label: "Demo gateway" }, { value: "cod", label: "Cash on delivery" }]} />
              <UrlSearch placeholder="Order #, gateway id, email…" className="sm:w-72" />
            </div>
          )}
        </Toolbar>
        {view === "payments" ? (
          <>
            <TableWrap>
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Order</Th>
                  <Th>Provider</Th>
                  <Th>Gateway reference</Th>
                  <Th>Status</Th>
                  <Th align="right">Amount</Th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p.id} className={rowClass}>
                    <Td className="whitespace-nowrap text-mist">{formatDateTime(p.createdAt)}</Td>
                    <Td>
                      {p.orderNumber ? (
                        <Link href={`/admin/orders/${p.orderNumber}`} className="font-mono text-[12.5px] font-semibold hover:text-flame">
                          {p.orderNumber}
                        </Link>
                      ) : (
                        <span className="text-[12px] text-smoke">No order (abandoned)</span>
                      )}
                      <p className="max-w-[200px] truncate text-[11.5px] text-smoke">{p.customerEmail}</p>
                    </Td>
                    <Td>
                      <span className="font-semibold capitalize">{p.provider === "cod" ? "Cash on delivery" : p.provider}</span>
                      {p.method && <p className="text-[11.5px] capitalize text-smoke">{p.method}</p>}
                    </Td>
                    <Td>
                      <Mono className="block max-w-[260px] truncate">{p.providerPaymentId ?? p.providerOrderId ?? "—"}</Mono>
                      {p.error && <p className="max-w-[260px] truncate text-[11.5px] text-danger" title={p.error}>{p.error}</p>}
                    </Td>
                    <Td>
                      <StatusBadge status={p.status} />
                    </Td>
                    <Td align="right" className="font-semibold">
                      {formatPrice(p.amount)} <span className="text-[10.5px] font-normal uppercase text-smoke">{p.currency}</span>
                    </Td>
                  </tr>
                ))}
                {!data.items.length && <EmptyRow colSpan={6} title="No transactions" />}
              </tbody>
            </TableWrap>
            <Pagination page={data.page} pageSize={data.pageSize} total={data.total} />
          </>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Order</Th>
                <Th>Reason</Th>
                <Th>Method</Th>
                <Th>By</Th>
                <Th>Status</Th>
                <Th align="right">Amount</Th>
              </tr>
            </thead>
            <tbody>
              {refunds.map((r) => (
                <tr key={r.id} className={rowClass}>
                  <Td className="whitespace-nowrap text-mist">{formatDateTime(r.createdAt)}</Td>
                  <Td>
                    {r.orderNumber ? (
                      <Link href={`/admin/orders/${r.orderNumber}`} className="font-mono text-[12.5px] font-semibold hover:text-flame">
                        {r.orderNumber}
                      </Link>
                    ) : (
                      "—"
                    )}
                    {r.returnId && <p className="text-[11px] text-berry">From a return</p>}
                  </Td>
                  <Td className="max-w-[260px] truncate text-mist">{r.reason ?? "—"}</Td>
                  <Td>
                    {titleCase(r.method)}
                    {r.providerRef && <Mono className="block max-w-[180px] truncate text-[11px]">{r.providerRef}</Mono>}
                  </Td>
                  <Td className="text-mist">{r.createdBy ?? "system"}</Td>
                  <Td>
                    <StatusBadge status={r.status} />
                  </Td>
                  <Td align="right" className="font-semibold text-danger">−{formatPrice(r.amount)}</Td>
                </tr>
              ))}
              {!refunds.length && <EmptyRow colSpan={7} title="No refunds yet" />}
            </tbody>
          </TableWrap>
        )}
      </div>
    </div>
  );
}
