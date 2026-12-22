import type { MetadataRoute } from "next";
import { api } from "@/lib/api";
import { getCategories, getPosts, getProducts } from "@/lib/queries";
import { site } from "@/lib/site";
import type { BlogCard, ContentPage } from "@/lib/types";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const fixed: MetadataRoute.Sitemap = [
    { url: site.url, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${site.url}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${site.url}/offers`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${site.url}/contact`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${site.url}/our-team`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${site.url}/about`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${site.url}/distributor`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${site.url}/distributor-form`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${site.url}/introducer`, changeFrequency: "yearly", priority: 0.5 },
  ];

  const products: MetadataRoute.Sitemap = [];
  try {
    for (let page = 1; page <= 20; page++) {
      const res = await getProducts({ page, pageSize: 100, sort: "name" });
      for (const p of res.items)
        products.push({ url: `${site.url}/product/${p.slug}`, changeFrequency: "weekly", priority: 0.8, images: p.image ? [`${site.url}${p.image}`] : undefined });
      if (page * 100 >= res.total) break;
    }
  } catch {}

  const categories = await getCategories().catch(() => []);
  const pages = await api<ContentPage[]>("/api/pages", { revalidate: 3600 }).catch(() => []);
  const posts = await getPosts({ pageSize: 50 }).catch(() => ({ items: [] as BlogCard[] }));

  return [
    ...fixed,
    ...categories.map((c) => ({ url: `${site.url}/shop?category=${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products,
    ...posts.items.map((p) => ({ url: `${site.url}/blog/${p.slug}`, lastModified: new Date(p.updatedAt), changeFrequency: "monthly" as const, priority: 0.6, images: p.coverImage ? [`${site.url}${p.coverImage}`] : undefined })),
    ...pages.filter((p) => p.slug !== "about").map((p) => ({ url: `${site.url}/pages/${p.slug}`, lastModified: new Date(p.updatedAt), changeFrequency: "monthly" as const, priority: 0.3 })),
  ];
}
