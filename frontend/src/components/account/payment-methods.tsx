"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Banknote, CreditCard, Lock, Pencil, Plus, ShieldCheck, Smartphone, Star, Trash2, Wallet } from "lucide-react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { toast } from "sonner";
import { addCard, deleteCard, startCardSetup, updateCard, type CardInput } from "@/app/actions/store";
import { Checkbox } from "@/components/auth/fields";
import { DemoCard, type DemoCardValues } from "@/components/checkout/demo-card";
import { STRIPE_APPEARANCE, stripeFor } from "@/components/checkout/stripe-pay";
import { Button } from "@/components/ui/button";
import type { SavedCard } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ConfirmDialog, Dialog } from "./dialog";

type Provider = "stripe" | "demo";

const BRANDS: Record<string, { label: string; bg: string }> = {
  visa: { label: "VISA", bg: "linear-gradient(135deg,#1a2a8a 0%,#2440c8 55%,#19c6ff 140%)" },
  mastercard: { label: "Mastercard", bg: "linear-gradient(135deg,#2b0f0a 0%,#a8321b 55%,#ffc21a 140%)" },
  amex: { label: "AMEX", bg: "linear-gradient(135deg,#06343a 0%,#0f7c84 55%,#7ee03a 140%)" },
  discover: { label: "DISCOVER", bg: "linear-gradient(135deg,#2a1606 0%,#c25a12 60%,#ffc21a 140%)" },
};
const brandOf = (b: string) => BRANDS[b] ?? { label: b.toUpperCase() || "CARD", bg: "linear-gradient(135deg,#1b1b22,#0b0b0f)" };
const expiry = (c: SavedCard) => `${String(c.expMonth).padStart(2, "0")}/${String(c.expYear).slice(-2)}`;
export const cardName = (c: SavedCard) => c.nickname || `${brandOf(c.brand).label === "VISA" ? "Visa" : brandOf(c.brand).label} •••• ${c.last4}`;

/** A saved card drawn as a physical card. */
export function CardFace({ card, className }: { card: SavedCard; className?: string }) {
  const brand = brandOf(card.brand);
  return (
    <div className={cn("relative aspect-[1.586] w-full overflow-hidden rounded-2xl p-5 text-bone shadow-[0_20px_60px_-25px_rgba(0,0,0,.9)]", className)} style={{ background: brand.bg }}>
      <div className="absolute -right-16 -top-16 size-48 rounded-full bg-white/10 blur-2xl" aria-hidden />
      <div className="absolute -bottom-20 -left-10 size-48 rounded-full bg-black/25 blur-2xl" aria-hidden />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-start justify-between gap-3">
          <div className="h-8 w-11 rounded-md bg-gradient-to-br from-[#f5d77a] via-[#d9b24c] to-[#9c7a2a] shadow-inner" aria-hidden />
          <span className="font-display text-lg font-black italic tracking-wider drop-shadow">{brand.label}</span>
        </div>
        <p className="font-mono text-lg tracking-[0.2em] drop-shadow sm:text-xl">•••• •••• •••• {card.last4}</p>
        <div className="flex items-end justify-between gap-3 font-mono text-[10.5px] uppercase">
          <div className="min-w-0">
            <p className="text-white/60">Card holder</p>
            <p className="truncate text-[12px] font-semibold">{card.holderName || "—"}</p>
          </div>
          <div className="text-right">
            <p className="text-white/60">Expires</p>
            <p className={cn("text-[12px] font-semibold", card.expired && "text-[#ffb4bc]")}>{expiry(card)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PaymentMethods({ cards, provider, publishableKey, codEnabled }: { cards: SavedCard[]; provider: Provider; publishableKey: string | null; codEnabled: boolean }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState<SavedCard | null>(null);
  const [removing, setRemoving] = useState<SavedCard | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const makeDefault = (c: SavedCard) => {
    setBusy(c.id);
    start(async () => {
      const res = await updateCard(c.id, { isDefault: true });
      setBusy(null);
      if (!res.ok) return void toast.error(res.error);
      toast.success(`${cardName(c)} is now your default card`);
      router.refresh();
    });
  };

  const confirmRemove = () => {
    if (!removing) return;
    const c = removing;
    start(async () => {
      const res = await deleteCard(c.id);
      if (!res.ok) return void toast.error(res.error);
      toast.success("Card removed");
      setRemoving(null);
      router.refresh();
    });
  };

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2">Wallet</p>
          <h2 className="h-display text-4xl sm:text-5xl">Payment methods</h2>
        </div>
        {cards.length > 0 && (
          <Button onClick={() => setAdding(true)}>
            <Plus className="size-4" /> Add card
          </Button>
        )}
      </div>

      {cards.length === 0 ? (
        <motion.button
          type="button"
          onClick={() => setAdding(true)}
          whileHover={{ y: -3 }}
          className="card group flex w-full flex-col items-center border-dashed px-6 py-16 text-center transition-colors hover:border-flame/40"
        >
          <span className="relative mb-5 grid size-16 place-items-center rounded-2xl bg-iron text-flame">
            <span className="spectrum absolute inset-x-3 -bottom-px h-px" />
            <CreditCard className="size-7" />
          </span>
          <span className="font-display text-xl font-extrabold uppercase">No saved cards</span>
          <span className="mt-2 max-w-sm text-sm text-mist">Save a card to check out in one tap. Your card details are stored securely by our payment provider.</span>
          <span className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-flame px-6 text-xs font-bold uppercase tracking-[0.08em] text-night transition-colors group-hover:bg-flame-soft">
            <Plus className="size-4" /> Add your first card
          </span>
        </motion.button>
      ) : (
        <motion.ul layout className="grid gap-5 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {cards.map((c) => (
              <motion.li
                key={c.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className={cn("card flex flex-col gap-4 p-4 sm:p-5", c.isDefault && "spectrum-border border-transparent")}
              >
                <motion.div whileHover={{ rotateX: -4, rotateY: 6, y: -2 }} transition={{ type: "spring", stiffness: 220, damping: 18 }} style={{ transformPerspective: 900 }}>
                  <CardFace card={c} />
                </motion.div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-bone">{cardName(c)}</p>
                    <p className="text-xs text-smoke">
                      {c.nickname ? `${brandOf(c.brand).label} •••• ${c.last4} · ` : ""}Expires {expiry(c)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sun/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-sun">
                        <Star className="size-3" fill="currentColor" /> Default
                      </span>
                    )}
                    {c.expired && <span className="rounded-full bg-danger/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-danger">Expired</span>}
                    {c.provider === "demo" && <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-smoke">Test card</span>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-white/[0.06] pt-3">
                  {!c.isDefault && !c.expired && (
                    <Button size="sm" variant="outline" onClick={() => makeDefault(c)} loading={pending && busy === c.id}>
                      <Star className="size-3.5" /> Make default
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => setRenaming(c)}>
                    <Pencil className="size-3.5" /> Rename
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setRemoving(c)} className="hover:!text-danger">
                    <Trash2 className="size-3.5" /> Remove
                  </Button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}

      {/* trust + other ways to pay */}
      <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="card flex gap-4 p-5 sm:p-6">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-volt/15 text-volt">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <h3 className="font-display text-lg font-black uppercase">Bank-level security</h3>
            <p className="mt-1 text-sm leading-relaxed text-mist">
              Card details are encrypted and stored by {provider === "stripe" ? "Stripe, a PCI DSS Level 1 certified payment provider" : "our payment provider"}. Supremo never sees or keeps your full card number or security code — only the card type, last 4 digits and expiry date so you can recognise it.
            </p>
          </div>
        </div>
        <div className="card p-5 sm:p-6">
          <h3 className="font-display text-lg font-black uppercase">Also at checkout</h3>
          <ul className="mt-3 space-y-2.5 text-sm text-mist">
            <li className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-xl bg-white/[0.05] text-flame"><CreditCard className="size-4" /></span>
              Pay with any new card — Visa, Mastercard, Amex
            </li>
            {provider === "stripe" && (
              <li className="flex items-center gap-3">
                <span className="grid size-8 place-items-center rounded-xl bg-white/[0.05] text-cyan"><Smartphone className="size-4" /></span>
                Apple Pay &amp; Google Pay on supported devices
              </li>
            )}
            {provider === "stripe" && (
              <li className="flex items-center gap-3">
                <span className="grid size-8 place-items-center rounded-xl bg-white/[0.05] text-sun"><Wallet className="size-4" /></span>
                Other wallets and pay-later options where offered
              </li>
            )}
            {codEnabled && (
              <li className="flex items-center gap-3">
                <span className="grid size-8 place-items-center rounded-xl bg-white/[0.05] text-volt"><Banknote className="size-4" /></span>
                Pay on delivery for eligible orders
              </li>
            )}
          </ul>
        </div>
      </div>

      <AddCardDialog open={adding} onClose={() => setAdding(false)} provider={provider} publishableKey={publishableKey} first={cards.length === 0} onAdded={() => router.refresh()} />
      <RenameDialog card={renaming} onClose={() => setRenaming(null)} onSaved={() => router.refresh()} />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={confirmRemove}
        pending={pending}
        title="Remove this card?"
        body={removing ? `${cardName(removing)} will be removed from your account. You can add it again any time.` : undefined}
        confirmLabel="Remove card"
      />
    </>
  );
}

/* ───────────── add a card ───────────── */

function AddCardDialog({ open, onClose, provider, publishableKey, first, onAdded }: { open: boolean; onClose: () => void; provider: Provider; publishableKey: string | null; first: boolean; onAdded: () => void }) {
  const [nickname, setNickname] = useState("");
  const [makeDefault, setMakeDefault] = useState(false);
  const [card, setCard] = useState<DemoCardValues>({ number: "", expiry: "", cvc: "", name: "" });
  const [setup, setSetup] = useState<{ clientSecret: string; key: string } | null>(null);
  const [pending, start] = useTransition();

  const reset = () => {
    setNickname("");
    setMakeDefault(false);
    setCard({ number: "", expiry: "", cvc: "", name: "" });
    setSetup(null);
  };
  const close = () => {
    if (pending) return;
    reset();
    onClose();
  };

  const save = (extra: CardInput) =>
    new Promise<boolean>((resolve) =>
      start(async () => {
        const res = await addCard({ ...extra, nickname: nickname.trim() || undefined, makeDefault: makeDefault || first });
        if (!res.ok) {
          toast.error(res.error);
          return resolve(false);
        }
        toast.success("Card saved", { description: `${res.data.brand.toUpperCase()} ending ${res.data.last4} is ready for checkout.` });
        reset();
        onClose();
        onAdded();
        resolve(true);
      }),
    );

  // Stripe needs a SetupIntent before its card form can load
  const openStripe = () =>
    start(async () => {
      const res = await startCardSetup();
      if (!res.ok) return void toast.error(res.error);
      if (!res.data.clientSecret || !(res.data.publishableKey || publishableKey)) return void toast.error("Card payments aren't available right now");
      setSetup({ clientSecret: res.data.clientSecret, key: (res.data.publishableKey || publishableKey)! });
    });

  const demoReady = card.number.replace(/\s/g, "").length >= 12 && /^\d{2}\/\d{2}$/.test(card.expiry) && card.cvc.length >= 3;

  return (
    <Dialog open={open} onClose={close} size="lg" title="Add a card" description="Save a card for faster checkout. You won't be charged now.">
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="card-nick">Nickname (optional)</label>
            <input id="card-nick" value={nickname} maxLength={40} onChange={(e) => setNickname(e.target.value)} placeholder="e.g. Personal, Work" className="input" />
          </div>
          {!first && (
            <div className="flex items-end pb-2.5">
              <Checkbox checked={makeDefault} onChange={(e) => setMakeDefault(e.target.checked)} label="Make this my default card" />
            </div>
          )}
        </div>

        {provider === "demo" ? (
          <>
            <div className="-mt-3">
              <DemoCard value={card} onChange={setCard} />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="ghost" onClick={close} disabled={pending}>Cancel</Button>
              <Button onClick={() => save({ cardNumber: card.number, expiry: card.expiry, cvc: card.cvc, holderName: card.name.trim() || undefined })} loading={pending} disabled={!demoReady}>
                <Lock className="size-4" /> Save card
              </Button>
            </div>
          </>
        ) : setup ? (
          <Elements stripe={stripeFor(setup.key)} options={{ clientSecret: setup.clientSecret, appearance: STRIPE_APPEARANCE }}>
            <StripeSetupForm onCancel={close} onConfirmed={(id) => save({ setupIntentId: id })} saving={pending} />
          </Elements>
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/[0.08] bg-night/40 p-6 text-center">
            <Lock className="size-6 text-volt" />
            <p className="max-w-sm text-sm text-mist">Your card is entered in Stripe&apos;s secure form and never touches our servers.</p>
            <Button onClick={openStripe} loading={pending}>Enter card details</Button>
          </div>
        )}
      </div>
    </Dialog>
  );
}

function StripeSetupForm({ onCancel, onConfirmed, saving }: { onCancel: () => void; onConfirmed: (setupIntentId: string) => Promise<boolean>; saving: boolean }) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setBusy(true);
    try {
      const { error, setupIntent } = await stripe.confirmSetup({
        elements,
        redirect: "if_required",
        confirmParams: { return_url: `${window.location.origin}/account/payments` },
      });
      if (error) return void toast.error(error.message ?? "Your card couldn't be saved");
      if (setupIntent?.status === "succeeded") await onConfirmed(setupIntent.id);
      else toast.error("Your bank is still checking this card. Please try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <PaymentElement options={{ layout: "tabs" }} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy || saving}>Cancel</Button>
        <Button type="submit" loading={busy || saving} disabled={!stripe}>
          <Lock className="size-4" /> Save card
        </Button>
      </div>
    </form>
  );
}

/* ───────────── rename ───────────── */

function RenameDialog({ card, onClose, onSaved }: { card: SavedCard | null; onClose: () => void; onSaved: () => void }) {
  const [value, setValue] = useState("");
  const [pending, start] = useTransition();
  const [forId, setForId] = useState<string | null>(null);
  if (card && card.id !== forId) {
    setForId(card.id);
    setValue(card.nickname ?? "");
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!card) return;
    start(async () => {
      const res = await updateCard(card.id, { nickname: value.trim() });
      if (!res.ok) return void toast.error(res.error);
      toast.success("Card renamed");
      onClose();
      onSaved();
    });
  };

  return (
    <Dialog open={!!card} onClose={() => !pending && onClose()} size="sm" title="Rename card" description={card ? `${brandOf(card.brand).label} ending ${card.last4}` : undefined}>
      <form onSubmit={save} className="space-y-5">
        <div>
          <label className="label" htmlFor="card-rename">Nickname</label>
          <input id="card-rename" value={value} maxLength={40} onChange={(e) => setValue(e.target.value)} placeholder="e.g. Personal, Work" className="input" />
          <p className="mt-1.5 text-xs text-smoke">Leave blank to show the card type and last 4 digits.</p>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>Cancel</Button>
          <Button type="submit" loading={pending}>Save</Button>
        </div>
      </form>
    </Dialog>
  );
}
