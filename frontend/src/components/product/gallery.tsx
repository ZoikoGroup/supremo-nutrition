"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Expand, X } from "lucide-react";
import { ProductImage } from "@/components/ui/product-image";
import { cn } from "@/lib/utils";

/** Product gallery: spotlight stage with cursor-follow zoom, thumbnails, swipe and a full-screen view. */
export function Gallery({ images, name, accent, active: activeProp }: { images: string[]; name: string; accent: string; active?: string | null }) {
  const list = images.length ? images : [""];
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [full, setFull] = useState(false);
  // a variant image chosen in the purchase panel takes over the stage
  const [lastActive, setLastActive] = useState(activeProp);
  if (activeProp !== lastActive) {
    setLastActive(activeProp);
    const k = activeProp ? list.indexOf(activeProp) : -1;
    if (k >= 0) setIndex(k);
  }
  const src = list[index];
  const isFacts = (i: number) => i === list.length - 1 && list.length > 2;

  const go = (d: number) => setIndex((i) => (i + d + list.length) % list.length);

  return (
    <div className="flex flex-col-reverse gap-4 lg:flex-row">
      {/* thumbnails */}
      <div className="scrollbar-none flex gap-3 overflow-x-auto lg:flex-col lg:overflow-visible">
        {list.map((img, i) => (
          <button
            key={img + i}
            onClick={() => setIndex(i)}
            className={cn(
              "stage relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 transition-all lg:size-24",
              i === index ? "border-flame" : "border-transparent opacity-60 hover:opacity-100",
            )}
            style={{ "--stage": accent } as React.CSSProperties}
            aria-label={`Show image ${i + 1}${isFacts(i) ? " (supplement facts)" : ""}`}
          >
            <ProductImage src={img} alt="" width={96} height={96} className="h-[85%] w-auto" />
            {isFacts(i) && <span className="absolute inset-x-0 bottom-0 bg-night/80 py-0.5 text-center text-[8px] font-bold uppercase tracking-wider">Facts</span>}
          </button>
        ))}
      </div>

      {/* stage */}
      <div className="relative flex-1">
        <motion.div
          className="stage relative aspect-square cursor-zoom-in overflow-hidden rounded-[2rem] border border-white/[0.06]"
          style={{ "--stage": accent } as React.CSSProperties}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          onMouseLeave={() => setZoom(null)}
          onClick={() => setFull(true)}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.2}
          onDragEnd={(_, info) => {
            if (info.offset.x < -60) go(1);
            else if (info.offset.x > 60) go(-1);
          }}
        >
          <div aria-hidden className="absolute inset-x-[20%] bottom-[8%] h-10 rounded-[50%] bg-black/70 blur-2xl" />
          <AnimatePresence mode="wait">
            <motion.div
              key={src}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.03 }}
              transition={{ duration: 0.35 }}
            >
              <ProductImage
                src={src}
                alt={`${name} — image ${index + 1}`}
                fill
                priority={index === 0}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className={cn(
                  "drop-shadow-[0_40px_50px_rgba(0,0,0,.6)] transition-transform duration-200",
                  isFacts(index) ? "p-[6%]" : "p-[10%]",
                )}
                style={zoom ? { transform: "scale(1.9)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
              />
            </motion.div>
          </AnimatePresence>
          <span className="glass absolute right-4 top-4 grid size-10 place-items-center rounded-full">
            <Expand className="size-4" />
          </span>
          {list.length > 1 && (
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 lg:hidden">
              {list.map((_, i) => (
                <span key={i} className={cn("h-1.5 rounded-full transition-all", i === index ? "w-6 bg-bone" : "w-1.5 bg-white/30")} />
              ))}
            </div>
          )}
        </motion.div>
      </div>

      <AnimatePresence>
        {full && (
          <motion.div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-night/95 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFull(false)}
          >
            <button className="absolute right-5 top-5 grid size-12 place-items-center rounded-full bg-white/10" aria-label="Close">
              <X className="size-5" />
            </button>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="relative h-[85vh] w-[90vw]" onClick={(e) => e.stopPropagation()}>
              <ProductImage src={src} alt={name} fill sizes="90vw" className="object-contain" />
            </motion.div>
            <div className="absolute bottom-6 flex gap-2" onClick={(e) => e.stopPropagation()}>
              {list.map((img, i) => (
                <button key={img + i} onClick={() => setIndex(i)} className={cn("size-3 rounded-full", i === index ? "bg-bone" : "bg-white/30")} aria-label={`Image ${i + 1}`} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
