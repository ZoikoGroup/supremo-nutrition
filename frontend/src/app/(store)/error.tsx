"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-24 text-center">
      <div>
        <p className="eyebrow">Something went wrong</p>
        <h1 className="h-display mt-4 text-4xl sm:text-5xl">We hit a snag.</h1>
        <p className="mx-auto mt-4 max-w-md text-mist">This page didn&apos;t load properly. It&apos;s usually temporary — please try again.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button onClick={reset}><RotateCcw className="size-4" /> Try again</Button>
          <ButtonLink href="/" variant="outline">Go home</ButtonLink>
        </div>
      </div>
    </div>
  );
}
