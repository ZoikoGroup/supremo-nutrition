/** Branded loader for store pages that don't have their own skeleton screen. */
export default function Loading() {
  return (
    <div className="grid min-h-[65vh] place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center">
        <div className="loader-mark">
          <span className="loader-ring" />
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static brand mark */}
          <img src="/brand/supremo-mark.png" alt="" width={225} height={380} className="loader-bolt" />
        </div>
        <p className="mt-6 flex items-center gap-1 font-display text-xs font-black uppercase tracking-[0.35em] text-mist">
          Loading
          <span className="loader-dot">.</span>
          <span className="loader-dot [animation-delay:.15s]">.</span>
          <span className="loader-dot [animation-delay:.3s]">.</span>
        </p>
        <span className="sr-only">Loading page</span>
      </div>
    </div>
  );
}
