"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { login, type FormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { AuthHeading, Checkbox, Field, FormAlert, PasswordField } from "./fields";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const registerHref = next ? `/register?next=${encodeURIComponent(next)}` : "/register";

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
      <AuthHeading
        eyebrow="Welcome back"
        title={
          <>
            Sign <span className="spectrum-text">in</span>
          </>
        }
        sub="Track orders, reorder favourites and check out in seconds."
      />
      <form action={action} className="space-y-5" noValidate>
        <FormAlert message={state?.error} />
        {next && <input type="hidden" name="next" value={next} />}
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          required
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={state?.fieldErrors?.email}
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Your password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={state?.fieldErrors?.password}
          hint={
            <Link href="/forgot-password" className="text-[13px] font-semibold text-flame transition-colors hover:text-flame-soft">
              Forgot password?
            </Link>
          }
        />
        <Checkbox name="remember" label="Keep me signed in for 7 days" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {pending ? "Signing in" : "Sign in"}
          {!pending && <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-1" />}
        </Button>
      </form>

      <div className="my-8 flex items-center gap-4 text-xs uppercase tracking-[0.2em] text-smoke">
        <span className="h-px flex-1 bg-white/[0.08]" /> New here? <span className="h-px flex-1 bg-white/[0.08]" />
      </div>
      <Link
        href={registerHref}
        className="group spectrum-border flex items-center justify-between rounded-2xl bg-coal px-5 py-4 transition-colors hover:bg-graphite"
      >
        <span>
          <span className="block text-sm font-bold text-bone">Create an account</span>
          <span className="block text-xs text-mist">
            Get <span className="font-bold text-sun">10% off</span> your first order with SUPREMO10
          </span>
        </span>
        <ArrowRight className="size-4 text-flame transition-transform group-hover:translate-x-1" />
      </Link>
    </motion.div>
  );
}
