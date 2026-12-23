import type { Metadata } from "next";
import { getPaymentConfig, listAddresses } from "@/app/actions/store";
import { CheckoutFlow } from "@/components/checkout/checkout-flow";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = { title: "Secure checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const session = await requireUser("/checkout");
  const [addresses, payment, settings] = await Promise.all([
    listAddresses(),
    getPaymentConfig().catch(() => ({ provider: "demo" as const, publishableKey: null, currency: "GBP" })),
    getSettings(),
  ]);
  return (
    <CheckoutFlow
      email={session.email}
      name={session.name}
      addresses={addresses.ok ? addresses.data : []}
      payment={payment}
      codEnabled={settings.codEnabled}
    />
  );
}
