import Image, { type ImageProps } from "next/image";
import { cn } from "@/lib/utils";

/** next/image for product renders: transparent WebPs from /public, or admin uploads served by the API. */
export function ProductImage({ src, alt, className, ...props }: Omit<ImageProps, "src"> & { src?: string | null }) {
  if (!src) {
    return (
      <div className={cn("grid place-items-center text-smoke", className)} aria-label={alt}>
        <span className="font-display text-3xl font-black opacity-30">S</span>
      </div>
    );
  }
  return <Image src={src} alt={alt} className={cn("object-contain", className)} {...props} />;
}
