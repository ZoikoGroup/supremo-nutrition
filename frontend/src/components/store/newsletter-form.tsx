"use client";

import { useState, useTransition } from "react";
import { motion } from "motion/react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { subscribe } from "@/app/actions/store";

export function NewsletterForm({ variant = "pill" }: { variant?: "pill" | "stacked" }) {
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

  if (variant === "stacked")
    return (
      <form onSubmit={submit} className="w-full">
        <label htmlFor="footer-email" className="mb-2 block text-sm font-bold text-bone">Email address</label>
        <input
          id="footer-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          className="h-12 w-full rounded-xl border-2 border-white/80 bg-transparent px-4 text-sm text-bone outline-none transition-colors placeholder:text-smoke focus:border-sun"
        />
        <button
          disabled={pending}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-sun text-base font-extrabold text-night transition-all hover:-translate-y-0.5 hover:shadow-[0_10px_30px_-10px_var(--color-sun)] disabled:opacity-70"
        >
          {pending ? <Loader2 className="size-5 animate-spin" /> : "Subscribe"}
        </button>
        <p className="mt-3 text-sm text-mist">
          Unsubscribe anytime.{" "}
          <Link href="/pages/privacy-policy" className="text-sun hover:underline">Privacy Policy</Link>.
        </p>
      </form>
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
