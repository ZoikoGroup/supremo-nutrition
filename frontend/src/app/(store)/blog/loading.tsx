import { BlogCardSkeleton } from "@/components/blog/blog-card";
import { Skeleton } from "@/components/ui/misc";

export default function Loading() {
  return (
    <div className="container-x pt-20" aria-busy="true">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-5 h-16 w-2/3" />
      <div className="mt-10 flex gap-2">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-9 w-28 rounded-full" />)}</div>
      <Skeleton className="mt-10 h-[420px] rounded-[2rem]" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <BlogCardSkeleton key={i} />)}</div>
    </div>
  );
}
