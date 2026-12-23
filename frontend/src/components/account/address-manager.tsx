"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Briefcase, Home, MapPin, MapPinned, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteAddress, saveAddress } from "@/app/actions/store";
import { Checkbox, FieldError } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import type { Address, AddressInput } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ConfirmDialog, Dialog } from "./dialog";

/* ───────────── Field group (reused by checkout) ───────────── */

export const COUNTRIES = [
  "United Kingdom",
  "Ireland",
  "France",
  "Germany",
  "Netherlands",
  "Spain",
  "Italy",
  "United States",
  "Canada",
  "Australia",
  "United Arab Emirates",
  "India",
];

export const ADDRESS_LABELS = [
  { value: "Home", icon: Home },
  { value: "Work", icon: Briefcase },
  { value: "Other", icon: MapPin },
] as const;

/** Every field as a string/boolean so inputs stay controlled. */
export type AddressValues = {
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

export type AddressErrors = Partial<Record<keyof AddressValues, string>>;

export function emptyAddress(from?: Partial<AddressInput> | null): AddressValues {
  return {
    label: from?.label ?? "Home",
    fullName: from?.fullName ?? "",
    phone: from?.phone ?? "",
    line1: from?.line1 ?? "",
    line2: from?.line2 ?? "",
    city: from?.city ?? "",
    state: from?.state ?? "",
    postalCode: from?.postalCode ?? "",
    country: from?.country || "United Kingdom",
    isDefault: from?.isDefault ?? false,
  };
}

/** Mirrors the API's AddressIn rules. Returns {} when valid. */
export function validateAddress(v: AddressValues): AddressErrors {
  const e: AddressErrors = {};
  if (v.fullName.trim().length < 2) e.fullName = "Enter the recipient's full name";
  if (v.phone.replace(/\D/g, "").length < 7) e.phone = "Enter a valid phone number";
  if (v.line1.trim().length < 3) e.line1 = "Enter the first line of the address";
  if (v.city.trim().length < 2) e.city = "Enter a town or city";
  const pc = v.postalCode.trim();
  if (!/^[A-Za-z0-9 -]{3,10}$/.test(pc)) e.postalCode = "Enter a valid postcode";
  else if (v.country === "United Kingdom" && !/^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*\d[A-Za-z]{2}$/.test(pc))
    e.postalCode = "Enter a valid UK postcode, e.g. SW1A 1AA";
  if (!v.country) e.country = "Choose a country";
  return e;
}

/** Converts form values into the API payload. */
export function toAddressInput(v: AddressValues): AddressInput {
  return {
    label: v.label || null,
    fullName: v.fullName.trim(),
    phone: v.phone.trim(),
    line1: v.line1.trim(),
    line2: v.line2.trim() || null,
    city: v.city.trim(),
    state: v.state.trim() || null,
    postalCode: v.postalCode.trim().toUpperCase(),
    country: v.country,
    isDefault: v.isDefault,
  };
}

function TextField({
  label,
  name,
  value,
  onChange,
  error,
  className,
  ...rest
}: {
  label: string;
  name: keyof AddressValues;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "name">) {
  const id = `addr-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error || undefined}
        className={cn("input", error && "border-danger/60 focus:border-danger focus:ring-danger/15")}
        {...rest}
      />
      <FieldError message={error} />
    </div>
  );
}

/**
 * Controlled address field group (no <form>). Used by the address book and checkout.
 * `onChange` receives the full next value object.
 */
export function AddressFields({
  value,
  onChange,
  errors = {},
  showLabel = true,
  showDefault = false,
}: {
  value: AddressValues;
  onChange: (next: AddressValues) => void;
  errors?: AddressErrors;
  showLabel?: boolean;
  showDefault?: boolean;
}) {
  const set = <K extends keyof AddressValues>(k: K) => (v: AddressValues[K]) => onChange({ ...value, [k]: v });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {showLabel && (
        <div className="sm:col-span-2">
          <p className="label">Save as</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Address label">
            {ADDRESS_LABELS.map(({ value: l, icon: Icon }) => {
              const on = value.label === l;
              return (
                <button
                  key={l}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set("label")(l)}
                  className={cn(
                    "relative inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors",
                    on ? "border-transparent text-night" : "border-white/10 text-mist hover:border-white/30 hover:text-bone",
                  )}
                >
                  {on && <motion.span layoutId="addr-label-chip" className="absolute inset-0 rounded-full bg-flame" transition={{ type: "spring", stiffness: 450, damping: 34 }} />}
                  <Icon className="relative size-3.5" />
                  <span className="relative">{l}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <TextField label="Full name" name="fullName" autoComplete="name" value={value.fullName} onChange={set("fullName")} error={errors.fullName} />
      <TextField
        label="Phone"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="07123 456789"
        value={value.phone}
        onChange={set("phone")}
        error={errors.phone}
      />
      <TextField
        label="Address line 1"
        name="line1"
        autoComplete="address-line1"
        placeholder="House number and street"
        className="sm:col-span-2"
        value={value.line1}
        onChange={set("line1")}
        error={errors.line1}
      />
      <TextField
        label="Address line 2 (optional)"
        name="line2"
        autoComplete="address-line2"
        placeholder="Flat, suite, building"
        className="sm:col-span-2"
        value={value.line2}
        onChange={set("line2")}
        error={errors.line2}
      />
      <TextField label="Town / City" name="city" autoComplete="address-level2" value={value.city} onChange={set("city")} error={errors.city} />
      <TextField label="County (optional)" name="state" autoComplete="address-level1" value={value.state} onChange={set("state")} error={errors.state} />
      <TextField
        label="Postcode"
        name="postalCode"
        autoComplete="postal-code"
        autoCapitalize="characters"
        placeholder={value.country === "United Kingdom" ? "SW1A 1AA" : ""}
        value={value.postalCode}
        onChange={set("postalCode")}
        error={errors.postalCode}
      />
      <div>
        <label htmlFor="addr-country" className="label">
          Country
        </label>
        <select
          id="addr-country"
          name="country"
          autoComplete="country-name"
          className="input"
          value={value.country}
          onChange={(e) => set("country")(e.target.value)}
        >
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <FieldError message={errors.country} />
      </div>
      {showDefault && (
        <Checkbox
          className="sm:col-span-2"
          label="Make this my default address"
          checked={value.isDefault}
          onChange={(e) => set("isDefault")(e.target.checked)}
        />
      )}
    </div>
  );
}

/** Address form with validation. `onSubmit` gets the API payload; return an error string to show it. */
export function AddressForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel = "Save address",
  pending,
  showDefault = true,
  id = "address-form",
}: {
  initial?: Partial<AddressInput> | null;
  onSubmit: (values: AddressInput) => void | string | Promise<void | string | undefined>;
  onCancel?: () => void;
  submitLabel?: string;
  pending?: boolean;
  showDefault?: boolean;
  id?: string;
}) {
  const [value, setValue] = useState(() => emptyAddress(initial));
  const [errors, setErrors] = useState<AddressErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function change(next: AddressValues) {
    setValue(next);
    if (submitted) setErrors(validateAddress(next));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    const errs = validateAddress(value);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setFormError(null);
    const err = await onSubmit(toAddressInput(value));
    if (typeof err === "string") setFormError(err);
  }

  return (
    <form id={id} onSubmit={submit} noValidate className="space-y-5">
      <AddressFields value={value} onChange={change} errors={errors} showDefault={showDefault} />
      <FieldError message={formError} />
      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Modal add/edit wrapper around AddressForm that saves through the API. */
export function AddressDialog({
  open,
  onClose,
  address,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  address?: Address | null;
  onSaved?: (a: Address) => void;
}) {
  const [pending, start] = useTransition();

  function save(values: AddressInput) {
    return new Promise<string | undefined>((resolve) =>
      start(async () => {
        const res = await saveAddress(values, address?.id);
        if (res.ok) {
          toast.success(address ? "Address updated" : "Address added");
          onSaved?.(res.data);
          onClose();
          resolve(undefined);
        } else resolve(res.error);
      }),
    );
  }

  return (
    <Dialog
      open={open}
      onClose={() => !pending && onClose()}
      size="lg"
      title={address ? "Edit address" : "Add a new address"}
      description="We deliver across the UK and to selected countries worldwide."
    >
      <AddressForm key={address?.id ?? "new"} initial={address} onSubmit={save} onCancel={onClose} pending={pending} submitLabel={address ? "Save changes" : "Add address"} />
    </Dialog>
  );
}

/* ───────────── Address book ───────────── */

export function AddressManager({ addresses }: { addresses: Address[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Address | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<Address | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function openNew() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(a: Address) {
    setEditing(a);
    setOpen(true);
  }

  function makeDefault(a: Address) {
    setBusy(a.id);
    start(async () => {
      const res = await saveAddress({ ...toAddressInput(emptyAddress(a)), isDefault: true }, a.id);
      setBusy(null);
      if (res.ok) {
        toast.success(`${a.label || "Address"} is now your default`);
        router.refresh();
      } else toast.error(res.error);
    });
  }

  function confirmDelete() {
    if (!deleting) return;
    const a = deleting;
    start(async () => {
      const res = await deleteAddress(a.id);
      if (res.ok) {
        toast.success("Address deleted");
        setDeleting(null);
        router.refresh();
      } else toast.error(res.error);
    });
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2">Address book</p>
          <h2 className="h-display text-4xl sm:text-5xl">Addresses</h2>
        </div>
        {addresses.length > 0 && (
          <Button onClick={openNew}>
            <Plus className="size-4" /> Add address
          </Button>
        )}
      </div>

      {addresses.length === 0 ? (
        <motion.button
          type="button"
          onClick={openNew}
          whileHover={{ y: -3 }}
          className="card group flex w-full flex-col items-center border-dashed px-6 py-16 text-center transition-colors hover:border-flame/40"
        >
          <span className="relative mb-5 grid size-16 place-items-center rounded-2xl bg-iron text-flame">
            <span className="spectrum absolute inset-x-3 -bottom-px h-px" />
            <MapPinned className="size-7" />
          </span>
          <span className="font-display text-xl font-extrabold uppercase">No saved addresses</span>
          <span className="mt-2 max-w-sm text-sm text-mist">Save an address for one-tap checkout next time.</span>
          <span className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-flame px-6 text-xs font-bold uppercase tracking-[0.08em] text-night transition-colors group-hover:bg-flame-soft">
            <Plus className="size-4" /> Add your first address
          </span>
        </motion.button>
      ) : (
        <motion.ul layout className="grid gap-4 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {addresses.map((a) => {
              const Icon = ADDRESS_LABELS.find((l) => l.value === a.label)?.icon ?? MapPin;
              return (
                <motion.li
                  key={a.id}
                  layout
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    "card group relative flex flex-col p-5 transition-colors sm:p-6",
                    a.isDefault ? "spectrum-border border-transparent" : "hover:border-white/15",
                  )}
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-bone">
                      <span className="grid size-8 place-items-center rounded-xl bg-white/[0.05] text-flame">
                        <Icon className="size-4" />
                      </span>
                      {a.label || "Address"}
                    </span>
                    {a.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sun/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-sun">
                        <Star className="size-3" fill="currentColor" /> Default
                      </span>
                    )}
                  </div>
                  <address className="flex-1 text-sm not-italic leading-relaxed text-mist">
                    <span className="font-semibold text-bone">{a.fullName}</span>
                    <br />
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ""}
                    <br />
                    {[a.city, a.state].filter(Boolean).join(", ")} {a.postalCode}
                    <br />
                    {a.country}
                    <br />
                    <span className="text-smoke">{a.phone}</span>
                  </address>
                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(a)}>
                      <Pencil className="size-3.5" /> Edit
                    </Button>
                    {!a.isDefault && (
                      <Button variant="ghost" size="sm" onClick={() => makeDefault(a)} loading={busy === a.id}>
                        {busy !== a.id && <Star className="size-3.5" />} Set default
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto text-smoke hover:bg-danger/10 hover:text-danger"
                      onClick={() => setDeleting(a)}
                      aria-label={`Delete ${a.label || "address"}`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
          <motion.li layout>
            <button
              type="button"
              onClick={openNew}
              className="group flex h-full min-h-48 w-full flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-white/10 text-sm font-semibold text-mist transition-all hover:border-flame/50 hover:bg-flame/[0.04] hover:text-bone"
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-white/[0.04] text-flame transition-transform duration-300 group-hover:rotate-90 group-hover:scale-110">
                <Plus className="size-5" />
              </span>
              Add a new address
            </button>
          </motion.li>
        </motion.ul>
      )}

      <AddressDialog open={open} onClose={() => setOpen(false)} address={editing} onSaved={() => router.refresh()} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => !pending && setDeleting(null)}
        onConfirm={confirmDelete}
        pending={pending}
        title="Delete this address?"
        body={
          deleting && (
            <>
              <span className="font-semibold text-bone">{deleting.fullName}</span>, {deleting.line1}, {deleting.postalCode} will be removed from your address
              book.
            </>
          )
        }
        confirmLabel="Delete"
      />
    </>
  );
}
