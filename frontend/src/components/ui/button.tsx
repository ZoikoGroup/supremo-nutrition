import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "light" | "outline" | "ghost" | "danger" | "spectrum";
type Size = "sm" | "md" | "lg" | "icon";

const base =
  "group/btn relative inline-flex select-none items-center justify-center gap-2 overflow-hidden rounded-full font-bold uppercase tracking-[0.08em] transition-all duration-300 ease-[var(--ease-snap)] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97]";

const variants: Record<Variant, string> = {
  primary:
    "bg-flame text-night hover:bg-flame-soft hover:shadow-[0_10px_40px_-8px_rgba(255,91,31,.65)]",
  light: "bg-bone text-night hover:bg-white hover:shadow-[0_10px_40px_-10px_rgba(255,255,255,.45)]",
  outline: "border border-white/15 text-bone hover:border-white/40 hover:bg-white/5",
  ghost: "text-mist hover:bg-white/5 hover:text-bone",
  danger: "bg-danger/15 text-danger hover:bg-danger hover:text-night",
  spectrum: "spectrum animate-spectrum text-night hover:shadow-[0_10px_40px_-8px_rgba(255,194,26,.55)]",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[11px]",
  md: "h-11 px-6 text-xs",
  lg: "h-14 px-8 text-[13px]",
  icon: "size-11 text-xs",
};

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

export function Button({ variant = "primary", size = "md", loading, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: React.ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return (
    <Link href={href} className={cn(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </Link>
  );
}
