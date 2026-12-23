"use server";

import { revalidatePath } from "next/cache";
import { api, attempt } from "@/lib/api";
import { getSession } from "@/lib/auth";

type Method = "POST" | "PUT" | "PATCH" | "DELETE";

/**
 * Generic admin mutation used by the admin panel's client components.
 * Only /api/admin/* paths are allowed, and the call carries the signed-in staff member's own token —
 * the API checks their role's permission for every endpoint.
 *
 * `revalidate` lists paths whose cached pages should refresh (e.g. ["/admin/products", "/shop"]).
 */
export async function adminMutate<T = unknown>(
  path: string,
  method: Method,
  body?: unknown,
  revalidate: string[] = [],
) {
  const session = await getSession();
  if (!session || session.role !== "STAFF") return { ok: false as const, error: "Admin access required" };
  if (!/^\/api\/admin\/[A-Za-z0-9/_.\-]+$/.test(path)) return { ok: false as const, error: "Invalid request" };
  const res = await attempt(() => api<T>(path, { method, body }));
  if (res.ok) for (const p of revalidate) revalidatePath(p, p === "/" ? "layout" : undefined);
  return res;
}

/** Image upload for product / banner / category forms. */
export async function uploadImage(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== "STAFF") return { ok: false as const, error: "Admin access required" };
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false as const, error: "Choose an image" };
  const fd = new FormData();
  fd.append("file", file);
  return attempt(() => api<{ url: string }>("/api/admin/upload", { method: "POST", body: fd }));
}

export type BlogImport = {
  title: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  images: number;
  tables: number;
  words: number;
  source: string;
  warnings: string[];
};

/** Converts a Word / PDF / Markdown / text file into a blog draft (images are uploaded, nothing else is saved). */
export async function importBlogDocument(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== "STAFF") return { ok: false as const, error: "Admin access required" };
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false as const, error: "Choose a file" };
  const fd = new FormData();
  fd.append("file", file, file.name);
  return attempt(() => api<BlogImport>("/api/admin/blog/import", { method: "POST", body: fd }));
}

/** Admin GET for client components that need fresh data after an action (e.g. stock ledger drawer). */
export async function adminFetch<T = unknown>(path: string, query?: Record<string, string>) {
  const session = await getSession();
  if (!session || session.role !== "STAFF") return { ok: false as const, error: "Admin access required" };
  if (!/^\/api\/admin\/[A-Za-z0-9/_.\-]+$/.test(path)) return { ok: false as const, error: "Invalid request" };
  return attempt(() => api<T>(path, { query }));
}
