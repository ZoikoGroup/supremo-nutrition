import "server-only";
import { cache } from "react";
import { api, apiOrNull } from "./api";
import type {
  Banner,
  BlogCard,
  BlogPostPage,
  Category,
  ContentPage,
  Facets,
  Goal,
  Offer,
  PageOf,
  ProductCardData,
  ProductDetail,
  ShippingMethod,
  StoreSettings,
} from "./types";

// Public catalogue data is cached briefly; admin edits show up within a minute.
const PUBLIC = 60;

export const getSettings = cache(() => api<StoreSettings>("/api/settings", { revalidate: PUBLIC }));

export const getCategories = cache(() => api<Category[]>("/api/categories", { revalidate: PUBLIC }));

export const getCategory = cache((slug: string) =>
  apiOrNull<Category>(`/api/categories/${encodeURIComponent(slug)}`, { revalidate: PUBLIC }),
);

export const getFacets = cache(() => api<Facets>("/api/facets", { revalidate: PUBLIC }));

export const getGoals = cache(() => api<Goal[]>("/api/goals", { revalidate: 3600 }));

export type ProductQuery = {
  q?: string;
  category?: string;
  goal?: string;
  flavour?: string | string[];
  min?: string | number;
  max?: string | number;
  inStock?: string | boolean;
  rating?: string | number;
  veg?: string | boolean;
  featured?: boolean;
  ids?: string;
  sort?: string;
  page?: string | number;
  pageSize?: number;
};

export async function getProducts(query: ProductQuery = {}) {
  return api<PageOf<ProductCardData>>("/api/products", {
    query: query as Record<string, string | string[]>,
    revalidate: PUBLIC,
  });
}

export const getProduct = cache((slug: string) =>
  apiOrNull<ProductDetail>(`/api/products/${encodeURIComponent(slug)}`, { revalidate: PUBLIC }),
);

export const getRelated = cache((slug: string, limit = 4) =>
  api<ProductCardData[]>(`/api/products/${encodeURIComponent(slug)}/related`, {
    query: { limit },
    revalidate: PUBLIC,
  }),
);

export const getBanners = cache((placement?: string) =>
  api<Banner[]>("/api/banners", { query: { placement }, revalidate: PUBLIC }),
);

export const getPage = cache((slug: string) =>
  apiOrNull<ContentPage>(`/api/pages/${encodeURIComponent(slug)}`, { revalidate: PUBLIC }),
);

export const getOffers = cache(() => api<Offer[]>("/api/offers", { revalidate: PUBLIC }));

export const getShippingMethods = cache(() =>
  api<ShippingMethod[]>("/api/shipping-methods", { revalidate: PUBLIC }),
);

/* ───────────── Journal ───────────── */
export type BlogQuery = { q?: string; category?: string; tag?: string; featured?: boolean; page?: number | string; pageSize?: number };

export const getPosts = cache((query: BlogQuery = {}) =>
  api<PageOf<BlogCard>>("/api/blog", { query: query as Record<string, string>, revalidate: PUBLIC }),
);

export const getPost = cache((slug: string) =>
  apiOrNull<BlogPostPage>(`/api/blog/${encodeURIComponent(slug)}`, { revalidate: PUBLIC }),
);

export const getBlogCategories = cache(() =>
  api<{ name: string; count: number }[]>("/api/blog/categories", { revalidate: PUBLIC }),
);

/* ───────────── Header menus ───────────── */
export type MenuCollection = {
  key: "performance" | "men" | "women";
  category: string;
  total: number;
  products: ProductCardData[];
  goals: Goal[];
  post: BlogCard | null;
};
export type NavMenus = { collections: MenuCollection[]; offers: Offer[]; popular: ProductCardData[] };

const MENU_SOURCES = [
  { key: "performance", category: "sports-performance", journal: "Performance" },
  { key: "men", category: "mens-health", journal: "Men's Health" },
  { key: "women", category: "womens-health", journal: "Women's Health" },
] as const;

/** Data for the Performance / Men / Women / Offers mega menus. Never throws: menus simply stay smaller. */
export const getNavMenus = cache(async (): Promise<NavMenus> => {
  const safe = <T,>(p: Promise<T>, fallback: T) => p.catch(() => fallback);
  const empty: PageOf<ProductCardData> = { items: [], total: 0, page: 1, pageSize: 0 };
  const emptyPosts: PageOf<BlogCard> = { items: [], total: 0, page: 1, pageSize: 0 };
  const [goals, offers, popular, ...rest] = await Promise.all([
    safe(getGoals(), [] as Goal[]),
    safe(getOffers(), [] as Offer[]),
    safe(getProducts({ sort: "popular", pageSize: 3 }), empty),
    ...MENU_SOURCES.flatMap((s) => [
      safe(getProducts({ category: s.category, sort: "featured", pageSize: 24 }), empty),
      safe(getPosts({ category: s.journal, pageSize: 1 }), emptyPosts),
    ]),
  ]);
  const collections = MENU_SOURCES.map((s, i) => {
    const products = rest[i * 2] as PageOf<ProductCardData>;
    const posts = rest[i * 2 + 1] as PageOf<BlogCard>;
    const used = new Set(products.items.flatMap((p) => p.goals));
    return {
      key: s.key,
      category: s.category,
      total: products.total,
      products: products.items.slice(0, 4),
      goals: goals.filter((g) => used.has(g.slug)),
      post: posts.items[0] ?? null,
    };
  });
  return { collections, offers, popular: (popular as PageOf<ProductCardData>).items };
});
