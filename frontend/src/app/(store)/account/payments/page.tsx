import type { Metadata } from "next";
import { getPaymentConfig } from "@/app/actions/store";
import { PaymentMethods } from "@/components/account/payment-methods";
import { api } from "@/lib/api";
import { getSettings } from "@/lib/queries";
import type { SavedCard } from "@/lib/types";

export const metadata: Metadata = { title: "Payment methods" };

export default async function PaymentsPage() {
  const [cards, payment, settings] = await Promise.all([
    api<SavedCard[]>("/api/account/cards"),
    getPaymentConfig().catch(() => ({ provider: "demo" as const, publishableKey: null, currency: "GBP" })),
    getSettings(),
  ]);
  return <PaymentMethods cards={cards} provider={payment.provider} publishableKey={payment.publishableKey} codEnabled={settings.codEnabled} />;
}
