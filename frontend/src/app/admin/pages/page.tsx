import { PagesManager } from "@/components/admin/pages-manager";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { ContentPage } from "@/lib/types";

export const metadata = { title: "Pages" };

export default async function PagesPage() {
  await requireAdmin("content");
  const pages = await api<ContentPage[]>("/api/admin/pages");
  return <PagesManager pages={pages} />;
}
