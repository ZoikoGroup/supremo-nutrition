import Image from "next/image";
import { Reveal } from "@/components/ui/reveal";

/** Full-bleed image header for brand/partner pages. */
export function PageHero({
  eyebrow,
  title,
  sub,
  image,
  position = "object-center",
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  sub?: string;
  image: string;
  position?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="noise relative isolate overflow-hidden">
      <Image src={image} alt="" fill priority sizes="100vw" className={`-z-20 object-cover ${position}`} />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,var(--color-night)_20%,rgba(10,10,12,.82)_50%,rgba(10,10,12,.45))]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-night to-transparent" />
      <div className="container-x py-24 sm:py-32 lg:py-40">
        <Reveal className="max-w-3xl">
          <p className="eyebrow mb-5 flex items-center gap-3"><span className="spectrum h-px w-10" />{eyebrow}</p>
          <h1 className="h-display text-5xl leading-[0.95] sm:text-7xl">{title}</h1>
          {sub && <p className="mt-6 max-w-xl text-lg text-mist">{sub}</p>}
          {children && <div className="mt-9 flex flex-wrap gap-3">{children}</div>}
        </Reveal>
      </div>
    </section>
  );
}
