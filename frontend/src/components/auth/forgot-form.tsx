"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, MailCheck } from "lucide-react";
import { requestPasswordReset } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { AuthHeading, Field, FormAlert } from "./fields";

const ease = [0.22, 1, 0.36, 1] as const;

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setFieldError("Enter a valid email");
      return;
    }
    setFieldError(null);
    start(async () => {
      const res = await requestPasswordReset(email.trim());
      if (res.ok) setSent(true);
      else setError(res.error);
    });
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sent ? (
        <motion.div key="sent" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease }}>
          <motion.div
            initial={{ scale: 0.5, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}
            className="relative mb-8 grid size-16 place-items-center rounded-2xl bg-volt/15 text-volt"
          >
            <span className="animate-pulse-ring absolute inset-0 rounded-2xl border border-volt/40" />
            <MailCheck className="size-7" />
          </motion.div>
          <AuthHeading
            eyebrow="Check your inbox"
            title="Link sent"
            sub={
              <>
                If an account exists for <span className="font-semibold text-bone">{email.trim()}</span>, we&apos;ve emailed a link to
                reset your password. It expires in 1 hour — check your spam folder if it doesn&apos;t arrive.
              </>
            }
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="outline" onClick={() => setSent(false)} className="flex-1">
              Use another email
            </Button>
            <Link
              href="/login"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-flame px-6 text-xs font-bold uppercase tracking-[0.08em] text-night transition-colors hover:bg-flame-soft"
            >
              Back to sign in
            </Link>
          </div>
        </motion.div>
      ) : (
        <motion.div key="form" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.5, ease }}>
          <AuthHeading
            eyebrow="Account recovery"
            title={
              <>
                Forgot <span className="spectrum-text">password?</span>
              </>
            }
            sub="Enter the email you shop with and we'll send you a secure link to set a new one."
          />
          <form onSubmit={submit} className="space-y-5" noValidate>
            <FormAlert message={error} />
            <Field
              label="Email"
              type="email"
              name="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldError}
            />
            <Button type="submit" size="lg" className="w-full" loading={pending}>
              Send reset link {!pending && <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-1" />}
            </Button>
          </form>
          <Link href="/login" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-mist transition-colors hover:text-bone">
            <ArrowLeft className="size-4" /> Back to sign in
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
