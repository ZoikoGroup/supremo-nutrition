import { Plus } from "lucide-react";
import { ProductsTable } from "@/components/admin/products-table";
import { PageHeader } from "@/components/admin/ui";
import { Pagination, Toolbar, UrlSearch, UrlSelect, UrlTabs } from "@/components/admin/url-controls";
import { ButtonLink } from "@/components/ui/button";
import { pageNum, sp } from "@/lib/admin";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { Category, PageOf, ProductCardData } from "@/lib/types";

export const metadata = { title: "Products" };

const PAGE_SIZE = 20;

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin("products");
  const params = await searchParams;
  const page = pageNum(params.page);
  const [data, categories, all] = await Promise.all([
    api<PageOf<ProductCardData>>("/api/admin/products", {
      query: { q: sp(params.q), category: sp(params.category), state: sp(params.state), page, pageSize: PAGE_SIZE },
    }),
    api<Category[]>("/api/admin/categories"),
    api<PageOf<ProductCardData>>("/api/admin/products", { query: { pageSize: 200 } }),
  ]);
  const counts = {
    all: all.total,
    active: all.items.filter((p) => p.isActive).length,
    draft: all.items.filter((p) => !p.isActive).length,
    out: all.items.filter((p) => p.totalStock <= 0).length,
  };

  return (
    <div>
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        description="Everything you sell — variants, pricing, stock and storefront content."
        actions={
          <ButtonLink href="/admin/products/new" size="sm">
            <Plus className="size-4" /> New product
          </ButtonLink>
        }
      />
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <Toolbar>
          <UrlTabs
            param="state"
            tabs={[
              { value: "", label: "All", count: counts.all },
              { value: "active", label: "Active", count: counts.active },
              { value: "draft", label: "Draft", count: counts.draft },
              { value: "out", label: "Out of stock", count: counts.out },
            ]}
          />
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:justify-end">
            <UrlSelect param="category" placeholder="All categories" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
            <UrlSearch placeholder="Search name or SKU…" className="sm:w-72" />
          </div>
        </Toolbar>
        <ProductsTable products={data.items} />
        <Pagination page={data.page} pageSize={data.pageSize} total={data.total} />
      </div>
    </div>
  );
}
