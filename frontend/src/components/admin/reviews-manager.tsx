"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, Check, EyeOff, MessageSquareText, Trash2 } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Stars } from "@/components/ui/misc";
import type { AdminReview } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { useConfirm } from "./controls";
import { useMutation } from "./use-mutation";

export function ReviewsManager({ reviews }: { reviews: AdminReview[] }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const reval = (slug: string) => ["/admin/reviews", `/product/${slug}`];

  if (!reviews.length)
    return (
      <div className="flex flex-col items-center px-6 py-16 text-center">
        <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-iron text-flame">
          <MessageSquareText className="size-6" />
        </span>
        <p className="font-display text-lg font-extrabold uppercase">All caught up</p>
        <p className="mt-1 text-sm text-smoke">No reviews in this view.</p>
      </div>
    );

  return (
    <div className="grid gap-3 p-4 lg:grid-cols-2">
      <AnimatePresence initial={false}>
        {reviews.map((r) => (
          <motion.article
            key={r.id}
            layout
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="flex flex-col rounded-2xl border border-white/[0.06] bg-coal/60 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Stars rating={r.rating} />
                {r.title && <p className="mt-1.5 font-semibold">{r.title}</p>}
              </div>
              {r.approved ? (
                <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-success">Published</span>
              ) : (
                <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-warning">Pending</span>
              )}
            </div>
            <p className="mt-2 line-clamp-5 flex-1 whitespace-pre-line text-[13.5px] text-mist">{r.body}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-smoke">
              <span className="font-semibold text-bone">{r.userName}</span>
              {r.verified && (
                <span className="inline-flex items-center gap-0.5 text-cyan">
                  <BadgeCheck className="size-3.5" /> Verified buyer
                </span>
              )}
              <span>·</span>
              <Link href={`/product/${r.productSlug}`} target="_blank" className="truncate hover:text-flame">
                {r.productName}
              </Link>
              <span>·</span>
              <span>{formatDateTime(r.createdAt)}</span>
            </div>
            <div className="mt-4 flex gap-2 border-t border-white/[0.05] pt-3">
              <Button
                size="sm"
                variant={r.approved ? "outline" : "primary"}
                loading={busy === r.id}
                onClick={() => run(r.id, () => adminMutate(`/api/admin/reviews/${r.id}`, "PATCH", undefined, reval(r.productSlug)), { success: r.approved ? "Review hidden" : "Review published" })}
              >
                {r.approved ? <EyeOff className="size-3.5" /> : <Check className="size-3.5" />} {r.approved ? "Hide" : "Approve"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="ml-auto hover:!text-danger"
                onClick={async () => {
                  if (await confirm({ title: "Delete review?", body: "This permanently removes the review." }))
                    run(`d${r.id}`, () => adminMutate(`/api/admin/reviews/${r.id}`, "DELETE", undefined, reval(r.productSlug)), { success: "Review deleted" });
                }}
              >
                <Trash2 className="size-3.5" /> Delete
              </Button>
            </div>
          </motion.article>
        ))}
      </AnimatePresence>
      {dialog}
    </div>
  );
}
