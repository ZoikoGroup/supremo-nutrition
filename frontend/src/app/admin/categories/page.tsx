import { CategoriesManager } from "@/components/admin/categories-manager";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { Category } from "@/lib/types";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdmin("products");
  const categories = await api<Category[]>("/api/admin/categories");
  return <CategoriesManager categories={categories} />;
}
