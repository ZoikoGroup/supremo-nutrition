import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import type { BlogCard as Post } from "@/lib/types";

const TONE: Record<string, string> = {
  Performance: "#ff5b1f",
  "Men's Health": "#19c6ff",
  "Women's Health": "#ff3d8b",
  "Sleep & Recovery": "#9b8cff",
  Nutrition: "#7ee03a",
  Offers: "#ffc21a",
};
export const toneFor = (category?: string | null) => (category && TONE[category]) || "#ff5b1f";

function Meta({ post, className }: { post: Post; className?: string }) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-smoke", className)}>
      {post.publishedAt && <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>}
      <span aria-hidden>·</span>
      <span className="inline-flex items-center gap-1"><Clock className="size-3" /> {post.readingMinutes} min read</span>
    </p>
  );
}

function Category({ name }: { name: string | null }) {
  if (!name) return null;
  const c = toneFor(name);
  return (
    <span className="inline-flex rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur-md" style={{ color: c, background: `linear-gradient(${c}26, ${c}26), rgba(8,8,10,.78)`, boxShadow: `inset 0 0 0 1px ${c}55` }}>
      {name}
    </span>
  );
}

export function BlogCard({ post, priority, className }: { post: Post; priority?: boolean; className?: string }) {
  return (
    <Link href={`/blog/${post.slug}`} className={cn("group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-white/[0.06] bg-graphite transition-colors hover:border-white/15", className)}>
      <div className="relative aspect-[16/9] overflow-hidden bg-iron">
        {post.coverImage && (
          <Image
            src={post.coverImage}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            priority={priority}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute left-4 top-4"><Category name={post.category} /></div>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <Meta post={post} />
        <h3 className="mt-3 line-clamp-3 font-display text-lg font-extrabold leading-snug transition-colors group-hover:text-flame">{post.title}</h3>
        {post.excerpt && <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-mist">{post.excerpt}</p>}
        <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-bone">
          Read article <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

/** Large, image-led card for the lead story. */
export function FeaturedPost({ post }: { post: Post }) {
  return (
    <Link href={`/blog/${post.slug}`} className="group relative grid overflow-hidden rounded-[2rem] border border-white/[0.06] bg-graphite lg:grid-cols-[1.35fr_1fr]">
      <div className="relative aspect-[16/9] overflow-hidden lg:aspect-auto lg:min-h-[420px]">
        {post.coverImage && (
          <Image src={post.coverImage} alt="" fill priority sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
        )}
      </div>
      <div className="flex flex-col justify-center gap-5 p-7 sm:p-10">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-flame">Featured</span>
          <Category name={post.category} />
        </div>
        <h2 className="h-display text-3xl leading-[1.05] transition-colors group-hover:text-flame sm:text-4xl">{post.title}</h2>
        {post.excerpt && <p className="line-clamp-3 leading-relaxed text-mist">{post.excerpt}</p>}
        <Meta post={post} />
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-bone px-6 py-3 text-sm font-bold text-night transition-transform group-hover:-translate-y-0.5">
          Read the article <ArrowUpRight className="size-4" />
        </span>
      </div>
    </Link>
  );
}

export function BlogCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-white/[0.06] bg-graphite">
      <div className="skeleton aspect-[16/9] rounded-none" />
      <div className="space-y-3 p-6">
        <div className="skeleton h-3 w-32" />
        <div className="skeleton h-5 w-full" />
        <div className="skeleton h-5 w-2/3" />
        <div className="skeleton h-3 w-full" />
      </div>
    </div>
  );
}
