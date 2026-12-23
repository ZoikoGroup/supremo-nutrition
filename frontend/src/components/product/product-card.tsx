"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { Heart, Leaf, Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { ProductImage } from "@/components/ui/product-image";
import { useWishlistToggle } from "@/components/store/sync";
import { accentFor } from "@/lib/accents";
import { useMounted } from "@/hooks/use-mounted";
import { useCart } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";
import { cn, formatPrice, percentOff, splitName } from "@/lib/utils";
import type { ProductCardData } from "@/lib/types";


/** Interactive product card: 3-D tilt, spotlight, image swap, quick add and wishlist. */
export function ProductCard({ product, priority, className }: { product: ProductCardData; priority?: boolean; className?: string }) {
  const add = useCart((s) => s.add);
  const mounted = useMounted();
  const saved = useWishlist((s) => s.ids.includes(product.id));
  const toggleWish = useWishlistToggle();
  const ref = useRef<HTMLDivElement>(null);
  const [kicker, rest] = splitName(product.name);
  const accent = accentFor(product.category?.slug);
  const off = percentOff(product.price, product.compareAtPrice);

  // pointer-driven tilt
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [6, -6]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(mx, [0, 1], [-6, 6]), { stiffness: 200, damping: 20 });
  const glowX = useTransform(mx, (v) => `${v * 100}%`);
  const glowY = useTransform(my, (v) => `${v * 100}%`);
  const glow = useMotionTemplate`radial-gradient(260px circle at ${glowX} ${glowY}, ${accent}33, transparent 70%)`;

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = ref.current!.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const onLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };

  const router = useRouter();
  const quickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    const v = product.defaultVariant;
    if (!v || !product.inStock) return;
    if (product.variantCount > 1) {
      router.push(`/product/${product.slug}`);
      return;
    }
    add({
      variantId: v.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      variantName: v.label,
      price: v.price,
      compareAtPrice: v.compareAtPrice,
      image: v.image || product.image,
      stock: v.stock,
    });
    toast.success("Added to bag", { description: product.name });
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      className={cn("group relative h-full", className)}
    >
      <Link
        href={`/product/${product.slug}`}
        className="relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-white/[0.06] bg-graphite transition-colors duration-500 hover:border-white/15"
      >
        {/* stage */}
        <div className="stage relative aspect-[4/5] overflow-hidden" style={{ "--stage": accent } as React.CSSProperties}>
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            style={{ background: glow }}
          />
          <div className="absolute inset-x-[14%] bottom-[9%] h-6 rounded-[50%] bg-black/70 blur-xl transition-all duration-500 group-hover:inset-x-[20%] group-hover:opacity-60" />
          <ProductImage
            src={product.image}
            alt={product.name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={cn(
              "p-[12%] drop-shadow-[0_24px_30px_rgba(0,0,0,.55)] transition-all duration-700 ease-[var(--ease-snap)] group-hover:-translate-y-2 group-hover:scale-[1.06]",
              product.hoverImage && "group-hover:opacity-0",
            )}
          />
          {product.hoverImage && (
            <ProductImage
              src={product.hoverImage}
              alt=""
              fill
              sizes="(max-width: 640px) 50vw, 25vw"
              className="scale-95 p-[12%] opacity-0 drop-shadow-[0_24px_30px_rgba(0,0,0,.55)] transition-all duration-700 ease-[var(--ease-snap)] group-hover:-translate-y-2 group-hover:scale-[1.04] group-hover:opacity-100"
            />
          )}

          {/* badges */}
          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {off > 0 && <span className="rounded-full bg-volt px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-night">-{off}%</span>}
            {product.badge && product.badge !== "Vegan" && (
              <span className="rounded-full bg-bone px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-night">{product.badge}</span>
            )}
            {product.isVeg && (
              <span className="flex items-center gap-1 rounded-full bg-night/70 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-volt backdrop-blur">
                <Leaf className="size-3" /> Vegan
              </span>
            )}
            {!product.inStock && <span className="rounded-full bg-night/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-mist">Sold out</span>}
            {product.inStock && product.totalStock <= 10 && (
              <span className="rounded-full bg-danger/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-night">Only {product.totalStock} left</span>
            )}
          </div>

          <button
            onClick={(e) => {
              e.preventDefault();
              toggleWish(product.id, product.name);
            }}
            className={cn(
              "absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-night/60 backdrop-blur transition-all hover:scale-110",
              mounted && saved ? "text-berry" : "text-mist hover:text-bone",
            )}
            aria-label={mounted && saved ? "Remove from wishlist" : "Save to wishlist"}
            aria-pressed={mounted && saved}
          >
            <motion.span key={String(mounted && saved)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}>
              <Heart className="size-[18px]" fill={mounted && saved ? "currentColor" : "none"} />
            </motion.span>
          </button>

          {/* quick add */}
          {product.inStock && (
            <button
              onClick={quickAdd}
              className="absolute inset-x-3 bottom-3 flex h-11 translate-y-3 items-center justify-center gap-2 rounded-full bg-bone text-[11px] font-black uppercase tracking-[0.14em] text-night opacity-0 shadow-xl transition-all duration-500 ease-[var(--ease-snap)] hover:bg-white group-hover:translate-y-0 group-hover:opacity-100 max-lg:hidden"
            >
              <Plus className="size-4" />
              {product.variantCount > 1 ? `Choose ${product.flavours.length > 1 ? "flavour" : "option"}` : "Quick add"}
            </button>
          )}
        </div>

        {/* info */}
        <div className="flex flex-1 flex-col gap-1.5 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: accent }}>
              {product.category?.name ?? product.brand}
            </span>
            {product.reviewCount > 0 && (
              <span className="flex shrink-0 items-center gap-1 text-xs text-mist">
                <Star className="size-3 text-sun" fill="currentColor" strokeWidth={0} />
                {product.rating.toFixed(1)}
                <span className="text-smoke">({product.reviewCount})</span>
              </span>
            )}
          </div>
          <h3 className="font-display text-[15px] font-extrabold uppercase leading-tight sm:text-base">
            {kicker && <span className="block text-[11px] font-bold tracking-[0.2em] text-smoke">{kicker}</span>}
            <span className="line-clamp-2">{rest}</span>
          </h3>
          <p className="line-clamp-1 min-h-4 text-xs text-smoke">{product.tagline ?? "\u00a0"}</p>
          <div className="mt-auto flex items-end justify-between gap-2 pt-3">
            <span className="flex items-baseline gap-2">
              {product.variantCount > 1 && <span className="text-[11px] text-smoke">from</span>}
              <span className="font-display text-lg font-black tabular-nums">{formatPrice(product.price)}</span>
              {off > 0 && <s className="text-xs text-smoke">{formatPrice(product.compareAtPrice!)}</s>}
            </span>
            {product.flavours.length > 1 && (
              <span className="text-[11px] text-smoke max-lg:hidden">{product.flavours.length} flavours</span>
            )}
          </div>
        </div>
      </Link>
      {/* mobile quick add */}
      {product.inStock && (
        <button
          onClick={quickAdd}
          className="absolute bottom-[18px] right-4 grid size-9 place-items-center rounded-full bg-bone text-night shadow-lg active:scale-90 lg:hidden"
          aria-label={`Add ${product.name} to bag`}
        >
          <Plus className="size-4" />
        </button>
      )}
    </motion.div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-white/[0.06] bg-graphite">
      <div className="skeleton aspect-[4/5] rounded-none" />
      <div className="space-y-2.5 p-5">
        <div className="skeleton h-3 w-1/3" />
        <div className="skeleton h-4 w-4/5" />
        <div className="skeleton h-3 w-2/3" />
        <div className="skeleton mt-4 h-5 w-1/4" />
      </div>
    </div>
  );
}
