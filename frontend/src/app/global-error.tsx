"use client";

import { useEffect } from "react";

const RELOAD_KEY = "sn-error-reload";

/**
 * Shown only when the whole page crashes. The usual cause is a browser tab still running the previous version after
 * a new one was deployed, which a fresh load fixes, so reload once automatically (at most once every 30 seconds, so
 * a real bug can't cause a reload loop) and only show this screen if the error comes back.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
    try {
      const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
      if (Date.now() - last < 30_000) return;
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch {
      return;
    }
    window.location.reload();
  }, [error]);

  return (
    <html lang="en-GB">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#0a0a0b", color: "#f5f5f5", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: 24 }}>
        <div>
          <p style={{ fontSize: 13, letterSpacing: "0.2em", textTransform: "uppercase", color: "#ffc21a", margin: 0 }}>Supremo Nutrition</p>
          <h1 style={{ fontSize: 32, margin: "12px 0 8px" }}>Something went wrong</h1>
          <p style={{ color: "#a1a1aa", margin: "0 0 24px" }}>Please try again. If it keeps happening, reload the page.</p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <button onClick={reset} style={{ padding: "12px 22px", borderRadius: 999, border: 0, background: "linear-gradient(90deg,#ff3d8b,#ff5b1f,#ffc21a)", color: "#0a0a0b", fontWeight: 700, cursor: "pointer" }}>
              Try again
            </button>
            <button onClick={() => window.location.reload()} style={{ padding: "12px 22px", borderRadius: 999, border: "1px solid #3f3f46", background: "transparent", color: "#f5f5f5", fontWeight: 600, cursor: "pointer" }}>
              Reload
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
