import Image from "next/image";
import { cn } from "@/lib/utils";

/** The Supremo bolt-S mark (official artwork). Size it with a height class, e.g. "h-8". */
export function LogoMark({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/supremo-mark.png"
      alt=""
      aria-hidden
      width={225}
      height={380}
      className={cn("h-8 w-auto select-none", className)}
      draggable={false}
      priority
    />
  );
}

/** Full Supremo Nutrition lockup (white wordmark — for dark backgrounds). Compact shows only the mark. */
export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  if (compact) return <LogoMark className={className} />;
  return (
    <Image
      src="/brand/supremo-logo.webp"
      alt="Supremo Nutrition"
      width={720}
      height={250}
      className={cn("h-11 w-auto select-none", className)}
      draggable={false}
      priority
    />
  );
}
