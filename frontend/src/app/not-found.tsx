import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <main className="noise relative grid min-h-screen place-items-center overflow-hidden px-6 text-center">
      <div aria-hidden className="spectrum absolute left-1/2 top-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-[120px]" />
      <div className="relative">
        <Link href="/" aria-label="Supremo Nutrition home" className="inline-block"><LogoMark className="mx-auto h-16" /></Link>
        <p className="h-display spectrum-text mt-8 text-[9rem] leading-none sm:text-[13rem]">404</p>
        <h1 className="h-display text-3xl sm:text-4xl">Missed the rep.</h1>
        <p className="mx-auto mt-4 max-w-md text-mist">The page you&apos;re after has moved or never existed. Let&apos;s get you back on track.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/shop" size="lg">Shop all products</ButtonLink>
          <ButtonLink href="/" variant="outline" size="lg">Home</ButtonLink>
        </div>
      </div>
    </main>
  );
}
