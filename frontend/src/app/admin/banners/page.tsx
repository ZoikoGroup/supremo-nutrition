import { BannersManager } from "@/components/admin/banners-manager";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { Banner } from "@/lib/types";

export const metadata = { title: "Banners" };

export default async function BannersPage() {
  await requireAdmin("content");
  const banners = await api<Banner[]>("/api/admin/banners");
  return <BannersManager banners={banners} />;
}
