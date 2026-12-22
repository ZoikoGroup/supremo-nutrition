import { BlogForm } from "@/components/admin/blog-form";
import { PageHeader } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { PageOf, ProductCardData } from "@/lib/types";

export const metadata = { title: "New article" };

export default async function NewArticlePage() {
  await requireAdmin("content");
  const [products, categories] = await Promise.all([
    api<PageOf<ProductCardData>>("/api/admin/products", { query: { pageSize: 200 } }),
    api<{ name: string }[]>("/api/blog/categories", { auth: false }).catch(() => []),
  ]);
  return (
    <div>
      <PageHeader eyebrow="Content" title="New article" back={{ href: "/admin/blog", label: "Blog" }} />
      <BlogForm products={products.items.map((p) => ({ slug: p.slug, name: p.name, image: p.image }))} categories={categories.map((c) => c.name)} />
    </div>
  );
}
