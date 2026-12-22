import { Skeleton } from "@/components/ui/misc";

export default function Loading() {
  return (
    <div className="container-x pt-10" aria-busy="true" aria-label="Loading product">
      <Skeleton className="mb-8 h-3 w-64" />
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="flex gap-4">
          <div className="hidden w-20 flex-col gap-3 sm:flex">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-square rounded-2xl" />)}
          </div>
          <Skeleton className="aspect-square flex-1 rounded-[2rem]" />
        </div>
        <div className="space-y-5">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-14 w-4/5" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-20 w-full" />
          <div className="flex gap-2">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-11 w-28 rounded-full" />)}</div>
          <div className="flex gap-3"><Skeleton className="h-14 w-36 rounded-full" /><Skeleton className="h-14 flex-1 rounded-full" /></div>
          <Skeleton className="h-14 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}
