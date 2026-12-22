import { AlertTriangle, Boxes, PackageX, PoundSterling } from "lucide-react";
import { InventoryTable } from "@/components/admin/inventory-table";
import { PageHeader, StatTile } from "@/components/admin/ui";
import { Toolbar, UrlSearch, UrlTabs } from "@/components/admin/url-controls";
import { sp } from "@/lib/admin";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { InventoryRow } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Inventory" };

export default async function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  await requireAdmin("inventory");
  const params = await searchParams;
  const q = sp(params.q);
  const status = sp(params.status);
  const all = await api<InventoryRow[]>("/api/admin/inventory", { query: { q } });
  const rows = status ? all.filter((r) => (status === "LOW" ? r.status !== "IN_STOCK" : r.status === status)) : all;
  const low = all.filter((r) => r.status === "LOW").length;
  const out = all.filter((r) => r.status === "OUT").length;
  const value = all.reduce((a, r) => a + r.price * Math.max(0, r.stock), 0);
  const units = all.reduce((a, r) => a + Math.max(0, r.stock), 0);

  return (
    <div>
      <PageHeader eyebrow="Catalogue" title="Inventory" description="Stock levels for every variant. Every change is written to the stock ledger." />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile label="SKUs" value={all.length} hint={`${units.toLocaleString("en-GB")} units on hand`} icon={<Boxes className="size-4" />} />
        <StatTile label="Low stock" value={low} tone="warning" hint="at or below threshold" icon={<AlertTriangle className="size-4" />} />
        <StatTile label="Out of stock" value={out} tone="danger" hint="can't be ordered" icon={<PackageX className="size-4" />} />
        <StatTile label="Stock value" value={formatPrice(value)} tone="flame" hint="at retail price" icon={<PoundSterling className="size-4" />} />
      </div>
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <Toolbar>
          <UrlTabs
            param="status"
            tabs={[
              { value: "", label: "All", count: all.length },
              { value: "IN_STOCK", label: "In stock", count: all.length - low - out },
              { value: "LOW", label: "Low & out", count: low + out },
              { value: "OUT", label: "Out", count: out },
            ]}
          />
          <UrlSearch placeholder="Search product or SKU…" className="sm:ml-auto sm:w-72" />
        </Toolbar>
        <InventoryTable rows={rows} />
      </div>
    </div>
  );
}
