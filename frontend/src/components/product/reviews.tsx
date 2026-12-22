"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, PenLine, Star } from "lucide-react";
import { toast } from "sonner";
import { addReview } from "@/app/actions/store";
import { Button } from "@/components/ui/button";
import { Stars } from "@/components/ui/misc";
import { cn, formatDate } from "@/lib/utils";
import type { ProductDetail } from "@/lib/types";

export function Reviews({ product, signedIn }: { product: ProductDetail; signedIn: boolean }) {
  const [writing, setWriting] = useState(false);
  const total = product.reviewCount;

  return (
    <section id="reviews" className="mt-24 scroll-mt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Reviews</p>
          <h2 className="h-display mt-3 text-3xl sm:text-4xl">What athletes say</h2>
        </div>
        {signedIn ? (
          <Button variant="outline" onClick={() => setWriting((w) => !w)}>
            <PenLine className="size-4" /> {writing ? "Close" : "Write a review"}
          </Button>
        ) : (
          <Link href={`/login?next=/product/${product.slug}%23reviews`} className="text-sm font-semibold text-flame hover:underline">
            Sign in to write a review
          </Link>
        )}
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[320px_1fr]">
        <div className="card h-fit p-6">
          <p className="font-display text-6xl font-black tabular-nums">{total ? product.rating.toFixed(1) : "–"}</p>
          <Stars rating={product.rating} size={18} className="mt-2" />
          <p className="mt-2 text-sm text-smoke">{total ? `Based on ${total} review${total > 1 ? "s" : ""}` : "No reviews yet"}</p>
          <div className="mt-6 space-y-2">
            {[5, 4, 3, 2, 1].map((s) => {
              const n = product.ratingBreakdown[String(s)] ?? 0;
              return (
                <div key={s} className="flex items-center gap-3 text-xs">
                  <span className="w-3 text-mist">{s}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <motion.div
                      className="spectrum h-full rounded-full"
                      initial={{ width: 0 }}
                      whileInView={{ width: total ? `${(n / total) * 100}%` : 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                    />
                  </div>
                  <span className="w-6 text-right tabular-nums text-smoke">{n}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <AnimatePresence>
            {writing && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <ReviewForm slug={product.slug} onDone={() => setWriting(false)} />
              </motion.div>
            )}
          </AnimatePresence>

          {product.reviews.length ? (
            <ul className="space-y-4">
              {product.reviews.map((r) => (
                <li key={r.id} className="card p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Stars rating={r.rating} />
                    <span className="text-xs text-smoke">{formatDate(r.createdAt)}</span>
                  </div>
                  {r.title && <h3 className="mt-3 font-semibold">{r.title}</h3>}
                  <p className="mt-2 text-sm leading-relaxed text-mist">{r.body}</p>
                  <p className="mt-4 flex items-center gap-2 text-xs text-smoke">
                    <span className="font-semibold text-bone">{r.userName}</span>
                    {r.verified && <span className="inline-flex items-center gap-1 text-volt"><BadgeCheck className="size-3.5" /> Verified buyer</span>}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            !writing && (
              <div className="card grid place-items-center gap-3 p-12 text-center">
                <Star className="size-8 text-smoke" />
                <p className="font-semibold">No reviews yet</p>
                <p className="max-w-sm text-sm text-smoke">Tried it? Your honest review helps other athletes choose the right stack.</p>
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}

function ReviewForm({ slug, onDone }: { slug: string; onDone: () => void }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [pending, start] = useTransition();

  const submit = (form: FormData) => {
    if (!rating) {
      toast.error("Please choose a star rating");
      return;
    }
    const body = String(form.get("body") ?? "").trim();
    if (body.length < 10) {
      toast.error("Please write at least a sentence");
      return;
    }
    start(async () => {
      const res = await addReview(slug, { rating, title: String(form.get("title") ?? "").trim(), body });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.data.approved ? "Thanks — your review is live" : "Thanks — your review will appear once approved");
      onDone();
    });
  };

  return (
    <form action={submit} className="card mb-6 space-y-4 p-6">
      <div>
        <p className="label">Your rating</p>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((s) => (
            <button key={s} type="button" onMouseEnter={() => setHover(s)} onClick={() => setRating(s)} aria-label={`${s} star${s > 1 ? "s" : ""}`}>
              <Star className={cn("size-7 transition-transform hover:scale-110", (hover || rating) >= s ? "fill-sun text-sun" : "text-iron")} />
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="rv-title">Headline (optional)</label>
        <input id="rv-title" name="title" maxLength={120} className="input" placeholder="Sum it up" />
      </div>
      <div>
        <label className="label" htmlFor="rv-body">Review</label>
        <textarea id="rv-body" name="body" rows={4} maxLength={2000} className="input" placeholder="Taste, mixability, results…" />
      </div>
      <Button type="submit" loading={pending}>Submit review</Button>
    </form>
  );
}
