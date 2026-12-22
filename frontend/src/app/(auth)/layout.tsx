import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, PackageSearch, Percent, Zap } from "lucide-react";
import { Logo } from "@/components/ui/logo";

const BENEFITS = [
  { icon: PackageSearch, title: "Track every order", body: "Live status from packing to your doorstep." },
  { icon: Zap, title: "Faster checkout", body: "Saved addresses and your bag on every device." },
  { icon: Percent, title: "10% off your first order", body: "Use code SUPREMO10 at checkout." },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-dvh flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* ───── Form side ───── */}
      <div className="relative flex flex-col px-5 pb-10 pt-6 sm:px-10 lg:px-16 xl:px-24">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-40 top-0 size-[420px] rounded-full bg-flame/10 blur-[120px] lg:hidden"
        />
        <header className="relative flex items-center justify-between">
          <Link href="/" aria-label="Supremo Nutrition home" className="transition-opacity hover:opacity-80">
            <Logo />
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-smoke transition-colors hover:text-bone"
          >
            <ArrowLeft className="size-3.5" /> Back to shop
          </Link>
        </header>

        <div className="relative flex flex-1 items-center py-12">
          <div className="mx-auto w-full max-w-[440px]">{children}</div>
        </div>

        <p className="relative text-center text-xs text-smoke lg:text-left">
          © {new Date().getFullYear()} Supremo Nutrition · Clean, research-backed supplements, made in the UK.
        </p>
      </div>

      {/* ───── Stage side ───── */}
      <aside
        className="stage noise relative hidden overflow-hidden border-l border-white/[0.06] lg:flex lg:flex-col"
        style={{ ["--stage" as string]: "var(--color-flame)" }}
      >
        <span className="spectrum animate-spectrum absolute inset-x-0 top-0 h-[3px]" aria-hidden />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(25,198,255,.10),transparent_40%)]" />
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(70%_60%_at_50%_45%,#000,transparent)]"
        />

        {/* giant outline wordmark */}
        <p
          aria-hidden
          className="h-display pointer-events-none absolute -right-6 top-[18%] select-none text-[13rem] leading-none text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.07)] xl:text-[16rem]"
        >
          Supremo
        </p>

        <div className="relative flex flex-1 items-center justify-center px-10 pt-16">
          <div className="relative h-[440px] w-full max-w-[560px] xl:h-[520px]">
            <div aria-hidden className="absolute bottom-6 left-1/2 h-10 w-3/4 -translate-x-1/2 rounded-[100%] bg-black/70 blur-2xl" />
            <div aria-hidden className="animate-pulse-ring absolute left-1/2 top-1/2 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full border border-flame/30" />
            <div className="animate-float absolute bottom-4 left-[4%] h-[78%] w-[52%] [animation-delay:-2.5s]">
              <Image
                src="/products/ultimate-testomaxx-1.webp"
                alt="Ultimate TestoMaxx"
                fill
                sizes="(min-width: 1024px) 26vw, 1px"
                className="object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,.6)]"
              />
            </div>
            <div className="animate-float absolute bottom-0 right-[2%] h-[92%] w-[58%]">
              <Image
                src="/products/ultimate-creatine-powder-1.webp"
                alt="Ultimate Creatine Powder"
                fill
                priority
                sizes="(min-width: 1024px) 30vw, 1px"
                className="object-contain drop-shadow-[0_40px_50px_rgba(0,0,0,.65)]"
              />
            </div>
          </div>
        </div>

        <div className="relative px-10 pb-12 xl:px-16">
          <p className="eyebrow mb-4 flex items-center gap-2">
            <span className="spectrum h-px w-8" /> The Supremo club
          </p>
          <h2 className="h-display max-w-lg text-5xl xl:text-6xl">
            Fuel the work. <span className="spectrum-text">Own the result.</span>
          </h2>
          <ul className="mt-8 grid gap-3 xl:grid-cols-3">
            {BENEFITS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="glass rounded-2xl p-4">
                <span className="mb-3 grid size-9 place-items-center rounded-xl bg-flame/15 text-flame">
                  <Icon className="size-4" />
                </span>
                <p className="text-sm font-bold text-bone">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-mist">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
