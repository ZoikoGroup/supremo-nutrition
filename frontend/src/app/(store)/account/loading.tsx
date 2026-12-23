import { Skeleton } from "@/components/ui/misc";

export default function AccountLoading() {
  return (
    <div className="space-y-10" aria-busy="true" aria-label="Loading your account">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card p-5 sm:p-6">
            <Skeleton className="mb-6 size-10" />
            <Skeleton className="h-9 w-20" />
            <Skeleton className="mt-2 h-3 w-24" />
          </div>
        ))}
      </div>
      <div>
        <Skeleton className="mb-2 h-3 w-28" />
        <Skeleton className="mb-5 h-8 w-56" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card flex items-center gap-6 p-5">
              <div className="flex -space-x-3">
                <Skeleton className="size-14 rounded-xl" />
                <Skeleton className="size-14 rounded-xl" />
              </div>
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-1.5 w-full max-w-sm" />
              </div>
              <Skeleton className="hidden h-6 w-20 sm:block" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="card p-5">
            <Skeleton className="mb-5 size-10" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-1.5 h-3 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
