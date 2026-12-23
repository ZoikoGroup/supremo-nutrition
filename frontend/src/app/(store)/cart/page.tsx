import type { Metadata } from "next";
import { CartView } from "@/components/checkout/cart-view";
import { getOffers } from "@/lib/queries";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default async function CartPage() {
  const offers = await getOffers().catch(() => []);
  return <CartView offers={offers.slice(0, 3)} />;
}
