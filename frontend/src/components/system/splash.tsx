"use client";

import { useEffect, useState } from "react";

const MIN_MS = 2100; // fallback when the animation can't be observed
const KEY = "sn-intro-seen";

/**
 * Branded "charge-up" intro, shown only when someone first opens the website (once per browser tab session —
 * refreshing or opening other pages doesn't replay it). It is CSS-animated and server-rendered so it starts before
 * any JavaScript runs; an inline script in <head> hides it before first paint when it was already shown.
 */
export function Splash() {
  // React owns this node: never remove it with el.remove(), or React later crashes reconciling <body>
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const el = document.getElementById("sn-splash");
    if (!el) return;
    if (document.documentElement.classList.contains("sn-intro-seen")) {
      queueMicrotask(() => setGone(true)); // already hidden by CSS
      return;
    }
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    let done = false;
    const exit = () => {
      if (done) return;
      done = true;
      el.classList.add("sp-out");
      // if React ever remounts this (e.g. the root layout re-renders), CSS keeps it hidden instead of replaying it
      setTimeout(() => document.documentElement.classList.add("sn-intro-seen"), 1100);
      setTimeout(() => setGone(true), 1100);
    };
    // reveal right after the 100% flash has played, however late the CSS started (slow networks, dev mode)
    const flash = el.getAnimations({ subtree: true }).find((a) => (a as CSSAnimation).animationName === "sp-flash");
    if (flash) flash.finished.then(() => setTimeout(exit, 120), exit);
    else setTimeout(exit, Math.max(0, MIN_MS - performance.now()));
    const cap = setTimeout(exit, 4500); // never hold the page longer than this
    return () => clearTimeout(cap);
  }, []);

  if (gone) return null;
  return (
    <div id="sn-splash" aria-hidden className="splash">
      {/* the two halves that slide apart to reveal the site */}
      <div className="sp-panel sp-top" />
      <div className="sp-panel sp-bottom" />
      <div className="sp-seam" />

      <div className="sp-stage">
        <div className="sp-aurora" />
        <div className="sp-grid" />

        <div className="sp-core">
          <svg className="sp-ring" viewBox="0 0 200 200">
            <defs>
              <linearGradient id="sp-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ff3d8b" />
                <stop offset="30%" stopColor="#ff5b1f" />
                <stop offset="55%" stopColor="#ffc21a" />
                <stop offset="78%" stopColor="#7ee03a" />
                <stop offset="100%" stopColor="#19c6ff" />
              </linearGradient>
            </defs>
            <circle className="sp-track" cx="100" cy="100" r="90" />
            <circle className="sp-ticks" cx="100" cy="100" r="78" />
            <circle className="sp-fill" cx="100" cy="100" r="90" />
          </svg>
          <span className="sp-orbit">
            <i />
          </span>
          <span className="sp-halo" />
          {/* eslint-disable-next-line @next/next/no-img-element -- must paint before hydration, without next/image */}
          <img src="/brand/supremo-mark.png" alt="" width={225} height={380} className="sp-bolt" />
          <span className="sp-flash" />
        </div>

        <p className="sp-word">
          {"SUPREMO".split("").map((ch, i) => (
            <span key={i} style={{ animationDelay: `${0.25 + i * 0.07}s` }}>
              {ch}
            </span>
          ))}
        </p>
        <p className="sp-tag">
          <span>Fuel</span>
          <i />
          <span>Train</span>
          <i />
          <span>Recover</span>
        </p>

        <div className="sp-meter">
          <span className="sp-count" />
          <span className="sp-label">Charging your stack</span>
        </div>
      </div>
    </div>
  );
}

/** Runs before first paint: skip the intro when it already played in this tab session. */
export const INTRO_SCRIPT = `try{if(sessionStorage.getItem("${KEY}"))document.documentElement.classList.add("sn-intro-seen")}catch(e){}`;
