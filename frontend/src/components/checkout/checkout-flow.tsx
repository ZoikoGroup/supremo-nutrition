"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, ArrowLeft, Banknote, Check, CreditCard, Lock, MapPin, Plus, ShieldCheck, Truck } from "lucide-react";
import { toast } from "sonner";
import { demoPay, placeOrder, reportPaymentFailed, startPayment, type PlaceOrderInput } from "@/app/actions/store";
import { AddressFields, emptyAddress, toAddressInput, validateAddress, type AddressErrors, type AddressValues } from "@/components/account/address-manager";
import { Logo } from "@/components/ui/logo";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { ProductImage } from "@/components/ui/product-image";
import { useMounted } from "@/hooks/use-mounted";
import { cartLines, useCart } from "@/store/cart";
import { cn, formatPrice } from "@/lib/utils";
import type { Address, Order, SavedCard } from "@/lib/types";
import { DemoCard, type DemoCardValues } from "./demo-card";
import { StripePay, stripeFor } from "./stripe-pay";
import { CouponBox, Totals } from "./summary";
import { useQuote } from "./use-quote";

type PaymentConfig = { provider: "stripe" | "demo"; publishableKey: string | null; currency: string };
type Intent = { paymentId: string; providerOrderId: string; clientSecret: string | null; publishableKey: string | null; amount: number };

export function CheckoutFlow({
  email,
  name,
  addresses,
  payment,
  codEnabled,
  cards = [],
}: {
  email: string;
  name: string;
  addresses: Address[];
  payment: PaymentConfig;
  codEnabled: boolean;
  /** Cards saved in the account (expired ones are left out). */
  cards?: SavedCard[];
}) {
  const router = useRouter();
  const mounted = useMounted();
  const { items, coupon, setCoupon, clear } = useCart();

  const preferred = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [addressId, setAddressId] = useState<string | "new">(preferred?.id ?? "new");
  const [draft, setDraft] = useState<AddressValues>(() => emptyAddress({ fullName: name }));
  const [errors, setErrors] = useState<AddressErrors>({});
  const [saveNew, setSaveNew] = useState(true);
  const [chosenShipping, setShippingMethodId] = useState<string | null>(null);
  const [chosenMethod, setMethod] = useState<"ONLINE" | "COD">("ONLINE");
  const [notes, setNotes] = useState("");
  const [card, setCard] = useState<DemoCardValues>({ number: "", expiry: "", cvc: "", name });
  const usable = cards.filter((c) => !c.expired);
  const [cardChoice, setCardChoice] = useState<string>(() => (usable.find((c) => c.isDefault) ?? usable[0])?.id ?? "new");
  const savedCard = usable.find((c) => c.id === cardChoice) ?? null;
  const [intent, setIntent] = useState<Intent | null>(null);
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(false);

  const locked = !!intent; // once a Stripe payment is open, the order can't change underneath it
  const { quote, loading } = useQuote(items, { coupon, shippingMethodId: chosenShipping, paymentMethod: chosenMethod, enabled: mounted && !placed });
  // until the shopper picks, use the API's default method; fall back to card if COD stops being available
  const shippingMethodId = chosenShipping ?? quote?.shippingMethodId ?? null;
  const method = chosenMethod === "COD" && quote && !quote.codAvailable ? "ONLINE" : chosenMethod;

  const address = useMemo(() => {
    if (addressId === "new") return toAddressInput(draft);
    const a = addresses.find((x) => x.id === addressId);
    return a ? toAddressInput(emptyAddress(a)) : null;
  }, [addressId, draft, addresses]);

  if (!mounted || (placed && !items.length))
    return (
      <div className="grid min-h-[70vh] place-items-center">
        <div className="flex flex-col items-center gap-4 text-mist">
          <span className="size-10 animate-spin rounded-full border-2 border-white/10 border-t-flame" />
          {placed ? "Confirming your order…" : "Loading checkout…"}
        </div>
      </div>
    );

  if (!items.length)
    return (
      <div className="container-x py-24">
        <EmptyState title="Nothing to check out" body="Your bag is empty." action={<ButtonLink href="/shop">Browse products</ButtonLink>} />
      </div>
    );

  const blocking = quote?.issues.length ? quote.issues : null;

  const validate = () => {
    if (addressId === "new") {
      const e = validateAddress(draft);
      setErrors(e);
      if (Object.keys(e).length) {
        toast.error("Please check your delivery address");
        document.getElementById("checkout-address")?.scrollIntoView({ behavior: "smooth", block: "start" });
        return false;
      }
    }
    if (!shippingMethodId) return toast.error("Choose a delivery option"), false;
    if (blocking) return toast.error("Please fix the issues with your bag first"), false;
    return true;
  };

  const base = (): Omit<PlaceOrderInput, "paymentMethod"> => ({
    items: cartLines(items),
    coupon: quote?.coupon?.code ?? null,
    shippingMethodId: shippingMethodId!,
    address: address!,
    saveAddress: addressId === "new" && saveNew,
    notes: notes.trim() || undefined,
  });

  const finish = (order: Order) => {
    setPlaced(true);
    router.replace(`/checkout/confirmation/${order.orderNumber}`);
    clear();
  };

  const submitOrder = async (input: PlaceOrderInput) => {
    const res = await placeOrder(input);
    if (!res.ok) {
      toast.error(res.error);
      return false;
    }
    finish(res.data);
    return true;
  };

  const onPlace = async () => {
    if (!validate()) return;
    setBusy(true);
    try {
      if (method === "COD") {
        await submitOrder({ ...base(), paymentMethod: "COD" });
        return;
      }
      const started = await startPayment({ items: cartLines(items), coupon: quote?.coupon?.code ?? null, shippingMethodId: shippingMethodId!, savedCardId: savedCard?.id ?? null });
      if (!started.ok) return void toast.error(started.error);
      if (started.data.provider === "stripe" && savedCard) {
        // the payment is already tied to the saved card: confirm it (Stripe shows 3-D Secure if the bank asks)
        const key = started.data.publishableKey ?? payment.publishableKey;
        const stripe = key ? await stripeFor(key) : null;
        if (!stripe || !started.data.clientSecret) return void toast.error("Card payments aren't available right now");
        const { error, paymentIntent } = await stripe.confirmCardPayment(started.data.clientSecret);
        if (error || paymentIntent?.status !== "succeeded") {
          const reason = error?.message ?? "Your payment didn't go through";
          await reportPaymentFailed(started.data.providerOrderId, reason);
          return void toast.error(reason);
        }
        await submitOrder({ ...base(), paymentMethod: "ONLINE", payment: { providerOrderId: paymentIntent.id } });
        return;
      }
      if (started.data.provider === "stripe") {
        setIntent(started.data);
        return;
      }
      const charged = savedCard
        ? await demoPay({ paymentId: started.data.paymentId, savedCardId: savedCard.id })
        : await demoPay({ paymentId: started.data.paymentId, cardNumber: card.number, expiry: card.expiry, cvc: card.cvc, name: card.name });
      if (!charged.ok) {
        await reportPaymentFailed(started.data.providerOrderId, charged.error);
        return void toast.error(charged.error);
      }
      await submitOrder({ ...base(), paymentMethod: "ONLINE", payment: charged.data });
    } finally {
      setBusy(false);
    }
  };

  const demoReady = payment.provider !== "demo" || !!savedCard || (card.number.replace(/\s/g, "").length >= 12 && /^\d{2}\s*\/\s*\d{2}$/.test(card.expiry) && card.cvc.length >= 3);

  return (
    <div className="pb-24">
      <div className="border-b border-white/[0.06]">
        <div className="container-x flex h-16 items-center justify-between">
          <Link href="/cart" className="flex items-center gap-2 text-sm text-mist hover:text-bone"><ArrowLeft className="size-4" /> Back to bag</Link>
          <span className="flex items-center gap-2 text-xs font-semibold text-smoke"><Lock className="size-3.5 text-volt" /> Secure checkout</span>
        </div>
      </div>

      <div className="container-x grid gap-10 pt-10 lg:grid-cols-[1fr_420px] lg:gap-14">
        <div className="space-y-6">
          <h1 className="h-display text-4xl sm:text-5xl">Checkout</h1>
          <p className="text-sm text-mist">Signed in as <b className="text-bone">{email}</b> — we&apos;ll send your confirmation here.</p>

          {/* 1 — address */}
          <Step n={1} title="Delivery address" id="checkout-address" disabled={locked}>
            {addresses.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.map((a) => (
                  <Choice key={a.id} on={addressId === a.id} onClick={() => setAddressId(a.id)}>
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-smoke"><MapPin className="size-3.5" /> {a.label || "Address"}{a.isDefault && " · Default"}</p>
                    <p className="mt-2 font-semibold">{a.fullName}</p>
                    <p className="mt-1 text-sm leading-relaxed text-mist">
                      {[a.line1, a.line2, a.city, a.postalCode].filter(Boolean).join(", ")}
                      <br />
                      {a.country}
                    </p>
                  </Choice>
                ))}
                <Choice on={addressId === "new"} onClick={() => setAddressId("new")}>
                  <span className="flex h-full min-h-20 items-center justify-center gap-2 font-semibold text-mist"><Plus className="size-4" /> New address</span>
                </Choice>
              </div>
            )}
            <AnimatePresence initial={false}>
              {addressId === "new" && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className={cn(addresses.length > 0 && "mt-6")}>
                    <AddressFields value={draft} onChange={(v) => { setDraft(v); if (Object.keys(errors).length) setErrors(validateAddress(v)); }} errors={errors} showLabel={false} />
                    <label className="mt-4 flex items-center gap-3 text-sm text-mist">
                      <input type="checkbox" checked={saveNew} onChange={(e) => setSaveNew(e.target.checked)} className="size-4 accent-flame" />
                      Save this address to my account
                    </label>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Step>

          {/* 2 — delivery */}
          <Step n={2} title="Delivery method" disabled={locked}>
            {!quote ? (
              <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="skeleton h-16 rounded-2xl" />)}</div>
            ) : (
              <div className="space-y-3">
                {quote.shippingMethods.map((m) => {
                  const free = m.freeAbove != null && quote.subtotal - quote.discount >= m.freeAbove;
                  return (
                    <Choice key={m.id} on={shippingMethodId === m.id} onClick={() => setShippingMethodId(m.id)} row>
                      <Truck className="size-5 shrink-0 text-mist" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{m.name}</p>
                        <p className="text-xs text-smoke">
                          {m.minDays}–{m.maxDays} working days{m.description ? ` · ${m.description}` : ""}
                          {m.freeAbove != null && !free && ` · Free over ${formatPrice(m.freeAbove)}`}
                        </p>
                      </div>
                      <span className="font-display font-extrabold tabular-nums">{free || m.rate === 0 ? <span className="text-volt">Free</span> : formatPrice(m.rate)}</span>
                    </Choice>
                  );
                })}
              </div>
            )}
          </Step>

          {/* 3 — payment */}
          <Step n={3} title="Payment">
            {!locked && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Choice on={method === "ONLINE"} onClick={() => setMethod("ONLINE")} row>
                  <CreditCard className="size-5 text-mist" />
                  <div>
                    <p className="font-semibold">Card &amp; wallets</p>
                    <p className="text-xs text-smoke">Visa, Mastercard, Amex, Apple Pay, Google Pay</p>
                  </div>
                </Choice>
                {codEnabled && quote?.codAvailable && (
                  <Choice on={method === "COD"} onClick={() => setMethod("COD")} row>
                    <Banknote className="size-5 text-mist" />
                    <div>
                      <p className="font-semibold">Pay on delivery</p>
                      <p className="text-xs text-smoke">{quote.codFee ? `${formatPrice(quote.codFee)} fee` : "No extra fee"}</p>
                    </div>
                  </Choice>
                )}
              </div>
            )}

            {method === "ONLINE" && !locked && usable.length > 0 && (
              <div className="mt-6">
                <div className="mb-3 flex items-center justify-between">
                  <p className="label !mb-0">Saved cards</p>
                  <Link href="/account/payments" className="text-xs font-semibold text-flame hover:underline">Manage cards</Link>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {usable.map((c) => (
                    <Choice key={c.id} on={cardChoice === c.id} onClick={() => setCardChoice(c.id)} row>
                      <span className="grid h-8 w-12 shrink-0 place-items-center rounded-md bg-gradient-to-br from-iron to-coal font-display text-[9px] font-black italic tracking-wide text-bone ring-1 ring-white/10">
                        {c.brand === "mastercard" ? "MC" : c.brand.toUpperCase().slice(0, 4)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{c.nickname || `•••• ${c.last4}`}</p>
                        <p className="text-xs text-smoke">
                          {c.nickname ? `•••• ${c.last4} · ` : ""}Expires {String(c.expMonth).padStart(2, "0")}/{String(c.expYear).slice(-2)}
                          {c.isDefault ? " · Default" : ""}
                        </p>
                      </div>
                    </Choice>
                  ))}
                  <Choice on={cardChoice === "new"} onClick={() => setCardChoice("new")} row>
                    <span className="grid h-8 w-12 shrink-0 place-items-center rounded-md border border-dashed border-white/20 text-mist">
                      <Plus className="size-4" />
                    </span>
                    <div>
                      <p className="font-semibold">Use a new card</p>
                      <p className="text-xs text-smoke">{payment.provider === "stripe" ? "Card, Apple Pay, Google Pay" : "Enter card details"}</p>
                    </div>
                  </Choice>
                </div>
              </div>
            )}

            {method === "ONLINE" && payment.provider === "demo" && !savedCard && <DemoCard value={card} onChange={setCard} />}

            {intent?.clientSecret && intent.publishableKey && (
              <StripePay
                clientSecret={intent.clientSecret}
                publishableKey={intent.publishableKey}
                amount={intent.amount}
                onCancel={() => setIntent(null)}
                onPaid={async (paymentIntentId) => {
                  const ok = await submitOrder({ ...base(), paymentMethod: "ONLINE", payment: { providerOrderId: paymentIntentId } });
                  if (!ok) setIntent(null);
                }}
                onFailed={(reason) => reportPaymentFailed(intent.providerOrderId, reason)}
              />
            )}

            {!locked && (
              <div className="mt-6">
                <label htmlFor="notes" className="label">Delivery notes (optional)</label>
                <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2} className="input" placeholder="e.g. leave with the concierge" />
              </div>
            )}
          </Step>
        </div>

        {/* summary */}
        <aside className="lg:sticky lg:top-8 lg:self-start">
          <div className="card space-y-6 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold">Your order</h2>
              {!locked && <Link href="/cart" className="text-xs font-semibold text-mist hover:text-bone">Edit bag</Link>}
            </div>
            <ul className="scrollbar-none max-h-72 space-y-4 overflow-y-auto">
              {items.map((i) => (
                <li key={i.variantId} className="flex items-center gap-4">
                  <div className="stage relative size-16 shrink-0 overflow-hidden rounded-xl">
                    <ProductImage src={i.image} alt={i.name} fill sizes="64px" className="object-contain p-1.5" />
                    <span className="absolute -right-0 -top-0 grid size-5 place-items-center rounded-bl-lg bg-bone text-[10px] font-black text-night">{i.quantity}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{i.name}</p>
                    <p className="text-xs text-smoke">{i.variantName}</p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{formatPrice(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
            {!locked && (
              <CouponBox applied={quote?.coupon ?? null} error={coupon ? quote?.couponError ?? null : null} loading={loading} onApply={setCoupon} />
            )}
            <Totals quote={quote} loading={loading} />

            {blocking && (
              <div role="alert" className="space-y-1 rounded-2xl border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
                {blocking.map((m) => <p key={m} className="flex gap-2"><AlertTriangle className="size-3.5 shrink-0" /> {m}</p>)}
                <Link href="/cart" className="font-semibold underline">Review bag</Link>
              </div>
            )}

            {!locked && (
              <Button size="lg" variant="spectrum" className="w-full" loading={busy} disabled={!quote || loading || !!blocking || !demoReady} onClick={onPlace}>
                {method === "COD" ? <>Place order · {quote ? formatPrice(quote.total) : "…"}</> : payment.provider === "stripe" && !savedCard ? <>Continue to payment <Lock className="size-4" /></> : <>Pay {quote ? formatPrice(quote.total) : "…"} <Lock className="size-4" /></>}
              </Button>
            )}
            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-smoke">
              <ShieldCheck className="size-4 shrink-0 text-volt" />
              Payments are encrypted and processed securely. By placing your order you agree to our <Link href="/pages/terms" className="underline">terms</Link> and <Link href="/pages/privacy-policy" className="underline">privacy policy</Link>.
            </p>
          </div>
          <div className="mt-6 flex justify-center opacity-40"><Logo /></div>
        </aside>
      </div>
    </div>
  );
}

function Step({ n, title, id, disabled, children }: { n: number; title: string; id?: string; disabled?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("card scroll-mt-24 p-6 transition-opacity sm:p-8", disabled && "opacity-50")} inert={disabled}>
      <h2 className="mb-6 flex items-center gap-3 font-display text-xl font-extrabold">
        <span className="spectrum grid size-8 place-items-center rounded-full text-sm font-black text-night">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Choice({ on, onClick, row, children }: { on: boolean; onClick: () => void; row?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "relative w-full rounded-2xl border p-4 text-left transition-all",
        row && "flex items-center gap-4",
        on ? "border-flame bg-flame/[0.07] shadow-[0_0_0_1px_var(--color-flame)]" : "border-white/10 hover:border-white/25",
      )}
    >
      {children}
      {on && (
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className={cn("grid size-5 shrink-0 place-items-center rounded-full bg-flame text-night", !row && "absolute right-3 top-3")}>
          <Check className="size-3" strokeWidth={3.5} />
        </motion.span>
      )}
    </button>
  );
}
