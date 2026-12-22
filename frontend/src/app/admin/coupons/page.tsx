import { CouponsManager } from "@/components/admin/coupons-manager";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { Coupon } from "@/lib/types";

export const metadata = { title: "Coupons" };

export default async function CouponsPage() {
  await requireAdmin("marketing");
  const coupons = await api<Coupon[]>("/api/admin/coupons");
  return <CouponsManager coupons={coupons} />;
}
