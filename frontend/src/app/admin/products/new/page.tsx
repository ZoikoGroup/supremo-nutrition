import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { Category, Goal } from "@/lib/types";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireAdmin("products");
  const [categories, goals] = await Promise.all([api<Category[]>("/api/admin/categories"), api<Goal[]>("/api/goals")]);
  return (
    <div>
      <PageHeader eyebrow="Catalogue" title="New product" back={{ href: "/admin/products", label: "Products" }} />
      <ProductForm categories={categories} goals={goals} />
    </div>
  );
}
