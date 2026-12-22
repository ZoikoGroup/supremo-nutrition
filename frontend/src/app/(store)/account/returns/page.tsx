import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Info, RotateCcw } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, StatusBadge } from "@/components/ui/misc";
import { ProductImage } from "@/components/ui/product-image";
import { Stagger, StaggerItem } from "@/components/ui/reveal";
import { api } from "@/lib/api";
import type { ReturnRequest, ReturnStatus } from "@/lib/types";
import { cn, formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Returns" };

const FLOW: ReturnStatus[] = ["REQUESTED", "APPROVED", "PICKED_UP", "RECEIVED", "REFUNDED"];
const FLOW_LABEL: Record<string, string> = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  PICKED_UP: "Collected",
  RECEIVED: "Received",
  REFUNDED: "Refunded",
};

export default async function ReturnsPage() {
  const returns = await api<ReturnRequest[]>("/api/account/returns");

  return (
    <div>
      <div className="mb-6">
        <p className="eyebrow mb-2">Returns & refunds</p>
        <h2 className="h-display text-4xl sm:text-5xl">Your returns</h2>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-cyan/20 bg-cyan/[0.06] px-4 py-3 text-sm text-mist">
        <Info className="mt-0.5 size-4 shrink-0 text-cyan" />
        <p>
          To start a return, open a delivered order and choose <strong className="text-bone">Request a return</strong>. Read our{" "}
          <Link href="/pages/returns-policy" className="font-semibold text-cyan underline underline-offset-4">
            returns policy
          </Link>
          .
        </p>
      </div>

      {returns.length === 0 ? (
        <EmptyState
          icon={<RotateCcw className="size-7" />}
          title="No returns"
          body="You haven't requested any returns. If something isn't right with an order, we'll make it right."
          action={
            <ButtonLink href="/account/orders?filter=delivered" variant="outline">
              View delivered orders
            </ButtonLink>
          }
        />
      ) : (
        <Stagger className="space-y-4">
          {returns.map((r) => {
            const step = FLOW.indexOf(r.status);
            const rejected = r.status === "REJECTED";
            return (
              <StaggerItem key={r.id}>
                <article className="card overflow-hidden">
                  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-coal/50 px-5 py-4 sm:px-6">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
                      <div>
                        <p className="text-smoke">RMA</p>
                        <p className="font-mono text-sm font-medium text-bone">{r.rmaNumber}</p>
                      </div>
                      <div>
                        <p className="text-smoke">Order</p>
                        <Link
                          href={`/account/orders/${r.orderNumber}`}
                          className="group inline-flex items-center gap-0.5 font-mono text-sm text-flame hover:text-flame-soft"
                        >
                          #{r.orderNumber}
                          <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </Link>
                      </div>
                      <div>
                        <p className="text-smoke">Requested</p>
                        <p className="text-sm font-semibold text-bone">{formatDate(r.createdAt)}</p>
                      </div>
                    </div>
                    <StatusBadge status={r.status} label={FLOW_LABEL[r.status]} />
                  </header>

                  <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_220px]">
                    <div>
                      <ul className="space-y-3">
                        {r.items.map((it) => (
                          <li key={it.orderItemId} className="flex items-center gap-3">
                            <div className="stage relative size-12 shrink-0 overflow-hidden rounded-xl">
                              <ProductImage src={it.image} alt={it.name} fill sizes="48px" className="p-1" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-1 text-sm font-semibold text-bone">{it.name}</p>
                              <p className="text-xs text-smoke">
                                {it.variantName ? `${it.variantName} · ` : ""}Qty {it.quantity}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-4 text-xs text-smoke">
                        <span className="font-semibold text-mist">Reason:</span> {r.reason}
                        {r.details ? ` — ${r.details}` : ""}
                      </p>
                      {r.adminNote && (
                        <p className="mt-3 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-xs text-mist">
                          <span className="font-semibold text-bone">Supremo team:</span> {r.adminNote}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col justify-between gap-4 rounded-2xl bg-coal p-4">
                      <div>
                        <p className="text-xs text-smoke">{r.status === "REFUNDED" ? "Refunded" : "Refund amount"}</p>
                        <p className={cn("font-display text-2xl font-black tabular-nums", r.status === "REFUNDED" ? "text-volt" : "text-bone")}>
                          {formatPrice(r.refundAmount)}
                        </p>
                      </div>
                      {rejected ? (
                        <p className="text-xs text-danger">This return wasn&apos;t approved. Contact us if you have questions.</p>
                      ) : (
                        <div>
                          <div className="flex gap-1" aria-hidden>
                            {FLOW.map((s, i) => (
                              <span
                                key={s}
                                className={cn("h-1.5 flex-1 rounded-full", i <= step ? (r.status === "REFUNDED" ? "bg-success" : "bg-flame") : "bg-white/[0.08]")}
                              />
                            ))}
                          </div>
                          <p className="mt-2 text-[11px] text-smoke">
                            Step {step + 1} of {FLOW.length} · {FLOW_LABEL[r.status]}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </Stagger>
      )}
    </div>
  );
}
