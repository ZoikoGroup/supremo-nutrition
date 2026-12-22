import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/misc";
import { api, apiOrNull } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { Category, Goal, ProductDetail } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const p = await apiOrNull<ProductDetail>(`/api/admin/products/${encodeURIComponent(id)}`);
  return { title: p ? `Edit ${p.name}` : "Product" };
}

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin("products");
  const { id } = await params;
  const [product, categories, goals] = await Promise.all([
    apiOrNull<ProductDetail>(`/api/admin/products/${encodeURIComponent(id)}`),
    api<Category[]>("/api/admin/categories"),
    api<Goal[]>("/api/goals"),
  ]);
  if (!product) notFound();
  return (
    <div>
      <PageHeader
        eyebrow="Catalogue · Edit product"
        title={product.name}
        back={{ href: "/admin/products", label: "Products" }}
        actions={
          <>
            <StatusBadge status={product.isActive ? "DELIVERED" : "VOID"} label={product.isActive ? "Active" : "Draft"} />
            {product.isActive && (
              <Link href={`/product/${product.slug}`} target="_blank" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-4 text-[11px] font-bold uppercase tracking-[0.08em] text-bone hover:bg-white/5">
                View live <ExternalLink className="size-3.5" />
              </Link>
            )}
          </>
        }
      />
      <ProductForm product={product} categories={categories} goals={goals} />
    </div>
  );
}
