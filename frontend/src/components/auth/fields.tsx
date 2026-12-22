"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Check, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** Inline field error that slides open/closed. */
export function FieldError({ id, message }: { id?: string; message?: string | null }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          key={message}
          id={id}
          role="alert"
          initial={{ opacity: 0, height: 0, y: -4 }}
          animate={{ opacity: 1, height: "auto", y: 0 }}
          exit={{ opacity: 0, height: 0, y: -4 }}
          transition={{ duration: 0.3, ease }}
          className="overflow-hidden"
        >
          <span className="flex items-center gap-1.5 pt-1.5 text-[13px] font-medium text-danger">
            <AlertCircle className="size-3.5 shrink-0" />
            {message}
          </span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/** Form-level error banner. */
export function FormAlert({ message }: { message?: string | null }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.div
          key={message}
          role="alert"
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.35, ease }}
          className="flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string | null;
  hint?: React.ReactNode;
  trailing?: React.ReactNode;
};

/** Label + input + animated error. */
export function Field({ label, error, hint, trailing, className, id: idProp, ...props }: FieldProps) {
  const auto = useId();
  const id = idProp ?? auto;
  const errId = `${id}-err`;
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="label">
          {label}
        </label>
        {hint}
      </div>
      <div className="relative">
        <input
          id={id}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? errId : undefined}
          className={cn(
            "input",
            trailing && "pr-12",
            error && "border-danger/60 hover:border-danger/70 focus:border-danger focus:ring-danger/15",
          )}
          {...props}
        />
        {trailing && <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>}
      </div>
      <FieldError id={errId} message={error} />
    </div>
  );
}

/** Password field with a show/hide toggle. */
export function PasswordField(props: Omit<FieldProps, "type" | "trailing">) {
  const [show, setShow] = useState(false);
  return (
    <Field
      {...props}
      type={show ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="grid size-9 place-items-center rounded-xl text-smoke transition-colors hover:bg-white/5 hover:text-bone"
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={show ? "hide" : "show"}
              initial={{ opacity: 0, rotate: -30, scale: 0.7 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 30, scale: 0.7 }}
              transition={{ duration: 0.18 }}
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </motion.span>
          </AnimatePresence>
        </button>
      }
    />
  );
}

/** Scores a password 0–4 using simple, transparent rules. */
export function passwordScore(pw: string) {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) s++;
  return pw.length < 8 ? Math.min(s, 1) : s;
}

const LEVELS = [
  { label: "Too short", color: "bg-danger", text: "text-danger" },
  { label: "Weak", color: "bg-danger", text: "text-danger" },
  { label: "Fair", color: "bg-warning", text: "text-warning" },
  { label: "Strong", color: "bg-volt", text: "text-volt" },
  { label: "Supreme", color: "spectrum", text: "spectrum-text" },
];

/** Live 4-segment strength meter + rule checklist. */
export function StrengthMeter({ password }: { password: string }) {
  const score = passwordScore(password);
  const level = LEVELS[score];
  const rules = [
    { ok: password.length >= 8, label: "8+ characters" },
    { ok: /[A-Za-z]/.test(password) && /\d/.test(password), label: "A letter & a number" },
    { ok: /[a-z]/.test(password) && /[A-Z]/.test(password), label: "Upper & lower case" },
    { ok: /[^A-Za-z0-9]/.test(password), label: "A symbol" },
  ];
  return (
    <div className="mt-2.5" aria-live="polite">
      <div className="flex items-center gap-3">
        <div className="grid flex-1 grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div
                className={cn("h-full rounded-full", level.color)}
                initial={false}
                animate={{ width: score >= i ? "100%" : "0%" }}
                transition={{ duration: 0.4, ease, delay: score >= i ? (i - 1) * 0.05 : 0 }}
              />
            </div>
          ))}
        </div>
        <span className={cn("w-16 text-right text-[11px] font-bold uppercase tracking-wider", password ? level.text : "text-smoke")}>
          {password ? level.label : "Strength"}
        </span>
      </div>
      <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1">
        {rules.map((r) => (
          <li key={r.label} className={cn("flex items-center gap-1.5 text-xs transition-colors", r.ok ? "text-bone" : "text-smoke")}>
            <span
              className={cn(
                "grid size-3.5 place-items-center rounded-full transition-all duration-300",
                r.ok ? "scale-100 bg-volt text-night" : "scale-90 bg-white/10 text-transparent",
              )}
            >
              <Check className="size-2.5" strokeWidth={4} />
            </span>
            {r.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Styled checkbox with label. */
export function Checkbox({
  label,
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { label: React.ReactNode }) {
  return (
    <label className={cn("group flex cursor-pointer items-start gap-3 text-sm text-mist", className)}>
      <span className="relative mt-0.5 grid size-5 shrink-0 place-items-center">
        <input type="checkbox" className="peer size-5 cursor-pointer appearance-none rounded-md border border-white/15 bg-coal transition-colors checked:border-flame checked:bg-flame group-hover:border-white/30 focus-visible:ring-4 focus-visible:ring-flame/20" {...props} />
        <Check className="pointer-events-none absolute size-3.5 scale-50 text-night opacity-0 transition-all duration-200 peer-checked:scale-100 peer-checked:opacity-100" strokeWidth={3.5} />
      </span>
      <span className="leading-snug">{label}</span>
    </label>
  );
}

/** Shared heading block for auth forms. */
export function AuthHeading({ eyebrow, title, sub }: { eyebrow: string; title: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-8">
      <p className="eyebrow mb-3 flex items-center gap-2">
        <span className="spectrum h-px w-8" />
        {eyebrow}
      </p>
      <h1 className="h-display text-5xl sm:text-6xl">{title}</h1>
      {sub && <p className="mt-4 text-[15px] text-mist">{sub}</p>}
    </div>
  );
}
