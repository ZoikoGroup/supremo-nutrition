import Image from "next/image";
import { cn } from "@/lib/utils";

/** Local renders (/products/…) and API uploads go through next/image; any other pasted URL is shown as-is. */
export function canOptimize(src: string) {
  return src.startsWith("/") || /\/uploads\//.test(src);
}

export function AdminThumb({
  src,
  alt,
  size = 44,
  className,
  rounded = "rounded-xl",
}: {
  src?: string | null;
  alt: string;
  /** Pixel size, or 0 to fill the parent (make it absolutely positioned via className). */
  size?: number;
  className?: string;
  rounded?: string;
}) {
  return (
    <span
      className={cn("stage relative inline-grid shrink-0 place-items-center overflow-hidden border border-white/[0.06]", rounded, className)}
      style={size ? { width: size, height: size } : undefined}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={size ? `${size * 2}px` : "320px"}
          className="object-contain p-1"
          unoptimized={!canOptimize(src)}
        />
      ) : (
        <span className="font-display text-sm font-black text-smoke/40">S</span>
      )}
    </span>
  );
}
