"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Brand-coloured progress bar along the top of the window while a new page loads.
 * Starts on any same-site link click (or back/forward) and completes when the URL actually changes.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const safety = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = useRef(false);

  useEffect(() => {
    const stopTimers = () => {
      if (timer.current) clearInterval(timer.current);
      if (safety.current) clearTimeout(safety.current);
    };
    const start = () => {
      if (active.current) return;
      active.current = true;
      stopTimers();
      setVisible(true);
      setProgress(8);
      // ease towards 90% — the last stretch happens when the page arrives
      timer.current = setInterval(() => setProgress((p) => (p < 90 ? p + (90 - p) * 0.08 : p)), 180);
      safety.current = setTimeout(() => finish(), 12000); // never get stuck (e.g. a download link)
    };
    const finish = () => {
      if (!active.current) return;
      active.current = false;
      stopTimers();
      setProgress(100);
      setTimeout(() => setVisible(false), 320);
      setTimeout(() => setProgress(0), 620);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return; // same page / #hash
      start();
    };
    const onPop = () => start();

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("sn:route-done", finish);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("sn:route-done", finish);
      stopTimers();
    };
  }, []);

  // the new page has rendered
  useEffect(() => {
    window.dispatchEvent(new Event("sn:route-done"));
  }, [pathname, search]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[200] h-[3px]" style={{ opacity: visible ? 1 : 0, transition: "opacity 300ms ease" }}>
      <div
        className="spectrum relative h-full origin-left shadow-[0_0_12px_rgba(255,91,31,.7)]"
        style={{ transform: `scaleX(${progress / 100})`, transition: progress === 0 ? "none" : "transform 200ms ease-out" }}
      >
        <span className="absolute -top-1 right-0 h-[11px] w-24 rounded-full bg-sun/70 blur-md" />
      </div>
    </div>
  );
}
