import { Skeleton } from "@/components/ui/misc";

export default function OrdersLoading() {
  return (
    <div aria-busy="true" aria-label="Loading orders">
      <Skeleton className="mb-2 h-3 w-28" />
      <Skeleton className="mb-6 h-11 w-64" />
      <Skeleton className="mb-6 h-11 w-full max-w-lg rounded-full" />
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] bg-coal/50 px-6 py-4">
              <div className="flex gap-6">
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-8 w-20" />
                <Skeleton className="hidden h-8 w-16 sm:block" />
              </div>
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <div className="flex items-center gap-5 p-6">
              <div className="flex -space-x-3">
                <Skeleton className="size-14 rounded-xl" />
                <Skeleton className="size-14 rounded-xl" />
                <Skeleton className="size-14 rounded-xl" />
              </div>
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-3 w-2/5" />
                <Skeleton className="h-1.5 w-full max-w-md" />
              </div>
              <Skeleton className="hidden h-9 w-32 rounded-full sm:block" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
