import { notFound } from "next/navigation";
import { BlogForm } from "@/components/admin/blog-form";
import { PageHeader } from "@/components/admin/ui";
import { api, apiOrNull } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { BlogPost, PageOf, ProductCardData } from "@/lib/types";

export const metadata = { title: "Edit article" };

export default async function EditArticlePage({ params }: PageProps<"/admin/blog/[id]">) {
  await requireAdmin("content");
  const { id } = await params;
  const [post, products, categories] = await Promise.all([
    apiOrNull<BlogPost>(`/api/admin/blog/${encodeURIComponent(id)}`),
    api<PageOf<ProductCardData>>("/api/admin/products", { query: { pageSize: 200 } }),
    api<{ name: string }[]>("/api/blog/categories", { auth: false }).catch(() => []),
  ]);
  if (!post) notFound();
  return (
    <div>
      <PageHeader eyebrow="Content" title={post.title} back={{ href: "/admin/blog", label: "Blog" }} />
      <BlogForm key={post.id} post={post} products={products.items.map((p) => ({ slug: p.slug, name: p.name, image: p.image }))} categories={categories.map((c) => c.name)} />
    </div>
  );
}
