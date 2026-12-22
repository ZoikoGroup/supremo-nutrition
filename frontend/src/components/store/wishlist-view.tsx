"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Heart } from "lucide-react";
import { productsByIds } from "@/app/actions/store";
import { ProductCard, ProductCardSkeleton } from "@/components/product/product-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { useMounted } from "@/hooks/use-mounted";
import { useWishlist } from "@/store/wishlist";
import type { ProductCardData } from "@/lib/types";

export function WishlistView() {
  const mounted = useMounted();
  const ids = useWishlist((s) => s.ids);
  const [products, setProducts] = useState<ProductCardData[] | null>(null);
  const key = ids.join(",");

  useEffect(() => {
    if (!mounted) return;
    let live = true;
    productsByIds(key ? key.split(",") : [])
      .then((p) => live && setProducts(p))
      .catch(() => live && setProducts([]));
    return () => {
      live = false;
    };
  }, [mounted, key]);

  const shown = products?.filter((p) => ids.includes(p.id)) ?? null;

  return (
    <div className="container-x py-12 sm:py-16">
      <p className="eyebrow">Saved for later</p>
      <h1 className="h-display mt-3 text-4xl sm:text-6xl">
        Wishlist {shown && shown.length > 0 && <span className="text-smoke">({shown.length})</span>}
      </h1>
      <div className="mt-10">
        {!mounted || shown === null ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {Array.from({ length: Math.max(4, Math.min(ids.length, 8)) }, (_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : shown.length === 0 ? (
          <EmptyState
            icon={<Heart className="size-8" />}
            title="Nothing saved yet"
            body="Tap the heart on any product to keep it here for later."
            action={<ButtonLink href="/shop" size="lg">Discover products <ArrowRight className="size-4" /></ButtonLink>}
          />
        ) : (
          <motion.div layout className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            <AnimatePresence>
              {shown.map((p) => (
                <motion.div key={p.id} layout className="h-full" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
                  <ProductCard product={p} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
}
