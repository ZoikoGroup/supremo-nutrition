"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Lock } from "lucide-react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";

const cache = new Map<string, ReturnType<typeof loadStripe>>();
const stripeFor = (key: string) => {
  if (!cache.has(key)) cache.set(key, loadStripe(key));
  return cache.get(key)!;
};

type Props = {
  clientSecret: string;
  publishableKey: string;
  amount: number;
  onPaid: (paymentIntentId: string) => Promise<void>;
  onFailed: (reason: string) => void;
  onCancel: () => void;
};

export function StripePay(props: Props) {
  const stripe = useMemo(() => stripeFor(props.publishableKey), [props.publishableKey]);
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-2">
      <Elements
        stripe={stripe}
        options={{
          clientSecret: props.clientSecret,
          appearance: {
            theme: "night",
            variables: {
              colorPrimary: "#ff5b1f",
              colorBackground: "#121216",
              colorText: "#f4f1ea",
              colorDanger: "#ff4d5e",
              borderRadius: "14px",
              fontFamily: "Manrope, system-ui, sans-serif",
            },
          },
        }}
      >
        <PayForm {...props} />
      </Elements>
    </motion.div>
  );
}

function PayForm({ amount, onPaid, onFailed, onCancel }: Props) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setBusy(true);
    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: "if_required",
        confirmParams: { return_url: `${window.location.origin}/account/orders` },
      });
      if (error) {
        onFailed(error.message ?? "Payment failed");
        toast.error(error.message ?? "Your payment didn't go through");
        return;
      }
      if (paymentIntent?.status === "succeeded") await onPaid(paymentIntent.id);
      else toast.error("Your payment is still processing. We'll email you once it completes.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={pay} className="space-y-5">
      <PaymentElement options={{ layout: "tabs" }} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="spectrum" size="lg" className="flex-1" loading={busy} disabled={!stripe}>
          <Lock className="size-4" /> Pay {formatPrice(amount)}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>Change order</Button>
      </div>
    </form>
  );
}
