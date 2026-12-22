"use client";

import { useState } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { Check, Link2 } from "lucide-react";
import { toast } from "sonner";
import { Facebook, XLogo } from "@/components/ui/social-icons";

/** Thin spectrum bar across the top of the viewport that tracks reading progress. */
export function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  return <motion.div aria-hidden className="spectrum fixed inset-x-0 top-0 z-[60] h-[3px] origin-left" style={{ scaleX }} />;
}

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  const links = [
    { label: "Share on X", Icon: XLogo, href: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(title)}` },
    { label: "Share on Facebook", Icon: Facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
  ];
  const btn = "grid size-10 place-items-center rounded-full border border-white/10 text-mist transition-all hover:-translate-y-0.5 hover:border-flame hover:text-flame";
  return (
    <div className="flex items-center gap-2">
      <span className="mr-1 text-xs font-bold uppercase tracking-wider text-smoke">Share</span>
      {links.map(({ label, Icon, href }) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={btn}><Icon className="size-4" /></a>
      ))}
      <a href={`https://wa.me/?text=${enc(`${title} ${url}`)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp" className={btn}>
        <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-1 1.2-.4.2-.7.1a8.2 8.2 0 0 1-4-3.5c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.8.4 3.6 3.6 0 0 0-1.1 2.6 6.2 6.2 0 0 0 1.3 3.3 14 14 0 0 0 5.5 4.9c2 .9 2.8 1 3.8.8a3.3 3.3 0 0 0 2.1-1.5 2.7 2.7 0 0 0 .2-1.5c-.1-.1-.3-.2-.6-.4zM12 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zM12 0a12 12 0 0 0-10.3 18L0 24l6.2-1.6A12 12 0 1 0 12 0z" /></svg>
      </a>
      <button
        className={btn}
        aria-label="Copy link"
        onClick={async () => {
          await navigator.clipboard?.writeText(url).catch(() => {});
          setCopied(true);
          toast.success("Link copied");
          setTimeout(() => setCopied(false), 1600);
        }}
      >
        {copied ? <Check className="size-4 text-volt" /> : <Link2 className="size-4" />}
      </button>
    </div>
  );
}
