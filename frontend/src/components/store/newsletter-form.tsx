"use client";

import { useState, useTransition } from "react";
import { motion } from "motion/react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { subscribe } from "@/app/actions/store";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast.error("Enter a valid email address");
      return;
    }
    start(async () => {
      const res = await subscribe(email);
      if (res.ok) setDone(true);
      else toast.error(res.error);
    });
  };

  if (done)
    return (
      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 font-semibold text-volt">
        <Check className="size-5" /> You&apos;re on the list — check your inbox.
      </motion.p>
    );

  return (
    <form onSubmit={submit} className="flex w-full max-w-md items-center gap-2 rounded-full border border-white/10 bg-night p-1.5 focus-within:border-flame">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@email.com"
        aria-label="Email address"
        className="h-11 min-w-0 flex-1 bg-transparent px-4 text-sm outline-none placeholder:text-smoke"
      />
      <button
        disabled={pending}
        className="flex h-11 items-center gap-2 rounded-full bg-flame px-5 text-xs font-bold uppercase tracking-widest text-night transition-colors hover:bg-flame-soft"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <>Join <ArrowRight className="size-4" /></>}
      </button>
    </form>
  );
}
