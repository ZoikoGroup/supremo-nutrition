"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/store/cart";

export function CopyCode({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  const setCoupon = useCart((s) => s.setCoupon);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard?.writeText(code).catch(() => {});
        setCoupon(code);
        setDone(true);
        toast.success(`${code} copied`, { description: "It's been added to your bag too." });
        setTimeout(() => setDone(false), 2000);
      }}
      className="mt-6 flex items-center justify-between rounded-2xl border border-dashed border-white/20 px-5 py-3 font-mono text-lg font-bold tracking-[0.2em] transition-colors hover:border-flame"
    >
      {code}
      {done ? <Check className="size-4 text-volt" /> : <Copy className="size-4 text-mist" />}
    </button>
  );
}
