"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ShieldCheck, TriangleAlert } from "lucide-react";
import { resetPassword } from "@/app/actions/auth";
import { Button, ButtonLink } from "@/components/ui/button";
import { AuthHeading, FormAlert, PasswordField, StrengthMeter } from "./fields";

const ease = [0.22, 1, 0.36, 1] as const;

export function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  if (!token) {
    return (
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
        <div className="mb-8 grid size-16 place-items-center rounded-2xl bg-warning/15 text-warning">
          <TriangleAlert className="size-7" />
        </div>
        <AuthHeading eyebrow="Reset password" title="Link invalid" sub="This reset link is missing or incomplete. Request a fresh one and use the newest email we send." />
        <ButtonLink href="/forgot-password" size="lg" className="w-full">
          Request a new link
        </ButtonLink>
      </motion.div>
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const fe: typeof errors = {};
    if (password.length < 8) fe.password = "Use at least 8 characters";
    else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) fe.password = "Include a letter and a number";
    if (password !== confirm) fe.confirm = "Passwords don't match";
    setErrors(fe);
    if (Object.keys(fe).length) return;
    start(async () => {
      const res = await resetPassword(token, password);
      if (res.ok) setDone(true);
      else setError(res.error);
    });
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {done ? (
        <motion.div key="done" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
          <motion.div
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 15, delay: 0.1 }}
            className="relative mb-8 grid size-16 place-items-center rounded-2xl bg-volt/15 text-volt"
          >
            <span className="animate-pulse-ring absolute inset-0 rounded-2xl border border-volt/40" />
            <ShieldCheck className="size-7" />
          </motion.div>
          <AuthHeading eyebrow="All set" title="Password updated" sub="Your new password is live. Sign in to pick up where you left off." />
          <ButtonLink href="/login" size="lg" className="w-full">
            Sign in <ArrowRight className="size-4" />
          </ButtonLink>
        </motion.div>
      ) : (
        <motion.div key="form" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.5, ease }}>
          <AuthHeading
            eyebrow="Reset password"
            title={
              <>
                New <span className="spectrum-text">password</span>
              </>
            }
            sub="Choose a strong password you don't use anywhere else."
          />
          <form onSubmit={submit} className="space-y-5" noValidate>
            <FormAlert message={error} />
            <div>
              <PasswordField
                label="New password"
                name="password"
                autoComplete="new-password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
              />
              <StrengthMeter password={password} />
            </div>
            <PasswordField
              label="Confirm new password"
              name="confirm"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              error={errors.confirm ?? (confirm && confirm !== password ? "Passwords don't match" : null)}
            />
            <Button type="submit" size="lg" className="w-full" loading={pending}>
              Update password
            </Button>
            {error && /expired|invalid/i.test(error) && (
              <p className="text-center text-sm text-mist">
                <Link href="/forgot-password" className="font-semibold text-flame hover:text-flame-soft">
                  Request a new reset link
                </Link>
              </p>
            )}
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
