"use client";

import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto mt-10 max-w-lg rounded-3xl border border-danger/25 bg-danger/[0.06] p-8 text-center">
      <div className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-danger/15 text-danger">
        <AlertTriangle className="size-5" />
      </div>
      <h1 className="font-display text-xl font-extrabold uppercase">Something went wrong</h1>
      <p className="mt-2 text-sm text-mist">
        {error.message && !error.message.includes("Server Components") ? error.message : "We couldn't load this page. The store API may be unavailable."}
      </p>
      {error.digest && <p className="mt-2 font-mono text-[11px] text-smoke">Ref {error.digest}</p>}
      <Button className="mt-6" size="sm" onClick={reset}>
        <RotateCw className="size-3.5" /> Try again
      </Button>
    </div>
  );
}
