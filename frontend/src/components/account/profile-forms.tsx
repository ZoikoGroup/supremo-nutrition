"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Mail, UserRound } from "lucide-react";
import { toast } from "sonner";
import { changePassword, updateProfile } from "@/app/actions/auth";
import { Checkbox, Field, FormAlert, PasswordField, StrengthMeter } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import type { User } from "@/lib/types";

function Panel({ icon, title, sub, children }: { icon: React.ReactNode; title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="card relative overflow-hidden p-5 sm:p-8">
      <div className="mb-6 flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-flame/15 text-flame">{icon}</span>
        <div>
          <h3 className="font-display text-xl font-black uppercase">{title}</h3>
          <p className="mt-0.5 text-sm text-mist">{sub}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function ProfileForm({ user }: { user: User }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [marketing, setMarketing] = useState(user.marketingOptIn);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const dirty = name !== user.name || phone !== (user.phone ?? "") || marketing !== user.marketingOptIn;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const fe: typeof errors = {};
    if (name.trim().length < 2) fe.name = "Please enter your full name";
    if (phone.trim() && phone.replace(/\D/g, "").length < 7) fe.phone = "Enter a valid phone number";
    setErrors(fe);
    if (Object.keys(fe).length) return;
    setError(null);
    start(async () => {
      const res = await updateProfile({ name: name.trim(), phone: phone.trim(), marketingOptIn: marketing });
      if (res.ok) {
        toast.success("Profile updated");
        router.refresh();
      } else setError(res.error);
    });
  }

  return (
    <Panel icon={<UserRound className="size-5" />} title="Personal details" sub="How we address you and reach you about orders.">
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormAlert message={error} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
          <Field
            label="Phone (optional)"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={errors.phone}
          />
        </div>
        <div>
          <p className="label">Email</p>
          <div className="flex h-12 items-center gap-3 rounded-2xl border border-white/[0.06] bg-night/50 px-4 text-[15px] text-smoke">
            <Mail className="size-4" />
            <span className="truncate">{user.email}</span>
          </div>
          <p className="mt-1.5 text-xs text-smoke">Need to change your email? Contact our support team.</p>
        </div>
        <div className="rounded-2xl border border-white/[0.06] bg-coal p-4">
          <Checkbox
            checked={marketing}
            onChange={(e) => setMarketing(e.target.checked)}
            label={
              <>
                <span className="block font-semibold text-bone">Offers & training tips</span>
                <span className="text-xs text-smoke">New launches, members-only codes and the occasional training guide. No spam.</span>
              </>
            }
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={pending} disabled={!dirty}>
            Save changes
          </Button>
        </div>
      </form>
    </Panel>
  );
}

export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const fe: typeof errors = {};
    if (!current) fe.current = "Enter your current password";
    if (next.length < 8) fe.next = "Use at least 8 characters";
    else if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) fe.next = "Include a letter and a number";
    else if (next === current) fe.next = "Choose a password different from your current one";
    if (next !== confirm) fe.confirm = "Passwords don't match";
    setErrors(fe);
    if (Object.keys(fe).length) return;
    setError(null);
    start(async () => {
      const res = await changePassword({ currentPassword: current, newPassword: next });
      if (res.ok) {
        toast.success("Password changed", { description: "Use your new password next time you sign in." });
        setCurrent("");
        setNext("");
        setConfirm("");
      } else if (/current/i.test(res.error)) setErrors({ current: res.error });
      else setError(res.error);
    });
  }

  return (
    <Panel icon={<KeyRound className="size-5" />} title="Password & security" sub="Use a unique password you don't use on other sites.">
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormAlert message={error} />
        <PasswordField
          label="Current password"
          name="currentPassword"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          error={errors.current}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <PasswordField label="New password" name="newPassword" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} error={errors.next} />
            <StrengthMeter password={next} />
          </div>
          <PasswordField
            label="Confirm new password"
            name="confirmPassword"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={errors.confirm ?? (confirm && confirm !== next ? "Passwords don't match" : null)}
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant="light" loading={pending}>
            Update password
          </Button>
        </div>
      </form>
    </Panel>
  );
}
