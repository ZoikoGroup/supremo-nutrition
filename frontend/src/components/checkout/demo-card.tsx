"use client";

import { motion } from "motion/react";
import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

export type DemoCardValues = { number: string; expiry: string; cvc: string; name: string };

const fmtNumber = (v: string) => v.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
const fmtExpiry = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

/** Card form for the built-in test gateway, used when Stripe keys aren't configured. No real card is charged. */
export function DemoCard({ value, onChange }: { value: DemoCardValues; onChange: (v: DemoCardValues) => void }) {
  const set = (k: keyof DemoCardValues) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...value, [k]: k === "number" ? fmtNumber(e.target.value) : k === "expiry" ? fmtExpiry(e.target.value) : k === "cvc" ? e.target.value.replace(/\D/g, "").slice(0, 4) : e.target.value });

  const digits = value.number.replace(/\s/g, "");
  const brand = /^4/.test(digits) ? "VISA" : /^(5[1-5]|2[2-7])/.test(digits) ? "MASTERCARD" : /^3[47]/.test(digits) ? "AMEX" : "";

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-[1fr_260px] md:items-center">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="label" htmlFor="cc-number">Card number</label>
          <input id="cc-number" inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" value={value.number} onChange={set("number")} className="input font-mono tracking-wider" />
        </div>
        <div>
          <label className="label" htmlFor="cc-exp">Expiry</label>
          <input id="cc-exp" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" value={value.expiry} onChange={set("expiry")} className="input font-mono" />
        </div>
        <div>
          <label className="label" htmlFor="cc-cvc">CVC</label>
          <input id="cc-cvc" inputMode="numeric" autoComplete="cc-csc" placeholder="123" value={value.cvc} onChange={set("cvc")} className="input font-mono" />
        </div>
        <div className="col-span-2">
          <label className="label" htmlFor="cc-name">Name on card</label>
          <input id="cc-name" autoComplete="cc-name" value={value.name} onChange={set("name")} className="input" />
        </div>
        <p className="col-span-2 flex items-start gap-2 rounded-xl border border-sun/20 bg-sun/[0.06] p-3 text-xs text-sun">
          <FlaskConical className="mt-0.5 size-3.5 shrink-0" />
          <span>Test mode — no real payment is taken. Use 4242 4242 4242 4242 with any future date and CVC. 4000 0000 0000 0002 simulates a decline.</span>
        </p>
      </div>

      {/* live card preview */}
      <motion.div
        aria-hidden
        className="relative hidden aspect-[1.586] overflow-hidden rounded-2xl p-5 shadow-2xl md:block"
        style={{ background: "linear-gradient(135deg,#1b1b22,#0b0b0f)" }}
        whileHover={{ rotateY: 8, rotateX: -6 }}
        transition={{ type: "spring", stiffness: 200, damping: 18 }}
      >
        <div className="spectrum absolute -right-10 -top-10 size-36 rounded-full opacity-40 blur-2xl" />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="h-7 w-9 rounded-md bg-gradient-to-br from-sun/80 to-flame/60" />
            <span className="font-display text-sm font-black italic tracking-wider">{brand}</span>
          </div>
          <p className={cn("font-mono text-[15px] tracking-[0.15em]", !value.number && "text-smoke")}>{value.number || "•••• •••• •••• ••••"}</p>
          <div className="flex justify-between font-mono text-[10px] uppercase text-mist">
            <span className="truncate">{value.name || "Your name"}</span>
            <span>{value.expiry || "MM/YY"}</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
