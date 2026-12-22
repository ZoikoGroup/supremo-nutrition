import { ShippingManager } from "@/components/admin/shipping-manager";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { ShippingMethod } from "@/lib/types";

export const metadata = { title: "Shipping" };

export default async function ShippingPage() {
  await requireAdmin("settings");
  const methods = await api<ShippingMethod[]>("/api/admin/shipping-methods");
  return <ShippingManager methods={methods} />;
}
