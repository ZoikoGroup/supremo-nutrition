import { ReturnsManager } from "@/components/admin/returns-manager";
import { PageHeader } from "@/components/admin/ui";
import { Toolbar, UrlTabs } from "@/components/admin/url-controls";
import { sp } from "@/lib/admin";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { ReturnRequest } from "@/lib/types";

export const metadata = { title: "Returns" };

const STATUSES = ["REQUESTED", "APPROVED", "PICKED_UP", "RECEIVED", "REFUNDED", "REJECTED"];

export default async function ReturnsPage({ searchParams }: PageProps<"/admin/returns">) {
  await requireAdmin("returns");
  const params = await searchParams;
  const status = sp(params.status);
  const all = await api<ReturnRequest[]>("/api/admin/returns");
  const open = ["REQUESTED", "APPROVED", "PICKED_UP", "RECEIVED"];
  const rows = status === "OPEN" ? all.filter((r) => open.includes(r.status)) : status ? all.filter((r) => r.status === status) : all;
  const count = (s: string) => all.filter((r) => r.status === s).length;
  return (
    <div>
      <PageHeader eyebrow="Sales" title="Returns" description="Approve, collect, inspect and refund return requests (RMAs)." />
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <Toolbar>
          <UrlTabs
            param="status"
            tabs={[
              { value: "", label: "All", count: all.length },
              { value: "OPEN", label: "Open", count: all.filter((r) => open.includes(r.status)).length },
              ...STATUSES.map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase().replace("_", " "), count: count(s) })),
            ]}
          />
        </Toolbar>
        <ReturnsManager returns={rows} openId={sp(params.open)} all={all} />
      </div>
    </div>
  );
}
