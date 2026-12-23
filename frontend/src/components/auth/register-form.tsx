"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { register, type FormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { AuthHeading, Checkbox, Field, FormAlert, PasswordField, StrengthMeter } from "./fields";

export function RegisterForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(register, undefined);
  const [v, setV] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [marketing, setMarketing] = useState(true);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value }));
  const fe = state?.fieldErrors ?? {};
  const mismatch = v.confirm.length > 0 && v.confirm !== v.password ? "Passwords don't match" : null;
  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : "/login";

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
      <AuthHeading
        eyebrow="Join Supremo"
        title={
          <>
            Create <span className="spectrum-text">account</span>
          </>
        }
        sub={
          <>
            Already a member?{" "}
            <Link href={loginHref} className="font-semibold text-flame hover:text-flame-soft">
              Sign in
            </Link>
          </>
        }
      />
      <form action={action} className="space-y-5" noValidate>
        <FormAlert message={state?.error} />
        {next && <input type="hidden" name="next" value={next} />}
        <Field label="Full name" name="name" autoComplete="name" placeholder="Alex Morgan" required autoFocus value={v.name} onChange={set("name")} error={fe.name} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            value={v.email}
            onChange={set("email")}
            error={fe.email}
          />
          <Field
            label="Phone (optional)"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="07123 456789"
            value={v.phone}
            onChange={set("phone")}
            error={fe.phone}
          />
        </div>
        <div>
          <PasswordField
            label="Password"
            name="password"
            autoComplete="new-password"
            placeholder="Create a password"
            required
            value={v.password}
            onChange={set("password")}
            error={fe.password}
          />
          <StrengthMeter password={v.password} />
        </div>
        <PasswordField
          label="Confirm password"
          name="confirm"
          autoComplete="new-password"
          placeholder="Repeat your password"
          required
          value={v.confirm}
          onChange={set("confirm")}
          error={fe.confirm ?? mismatch}
        />
        <Checkbox
          name="marketing"
          checked={marketing}
          onChange={(e) => setMarketing(e.target.checked)}
          label="Send me training tips, new launches and members-only offers. Unsubscribe anytime."
        />
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {pending ? "Creating account" : "Create account"}
          {!pending && <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-1" />}
        </Button>
        <p className="text-center text-xs leading-relaxed text-smoke">
          By creating an account you agree to our{" "}
          <Link href="/pages/terms" className="text-mist underline underline-offset-4 hover:text-bone">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/pages/privacy-policy" className="text-mist underline underline-offset-4 hover:text-bone">
            Privacy Policy
          </Link>
          .
        </p>
      </form>
    </motion.div>
  );
}
