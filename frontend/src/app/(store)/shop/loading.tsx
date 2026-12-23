import { ProductCardSkeleton } from "@/components/product/product-card";

export default function ShopLoading() {
  return (
    <>
      <div className="border-b border-white/10">
        <div className="container-x py-16">
          <div className="skeleton h-3 w-40" />
          <div className="skeleton mt-6 h-16 w-2/3 max-w-xl" />
          <div className="skeleton mt-5 h-4 w-1/2 max-w-md" />
        </div>
      </div>
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[260px_1fr]">
        <div className="hidden space-y-4 lg:block">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-6" />)}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      </div>
    </>
  );
}
