import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Clock, Globe2, ShieldCheck } from "lucide-react";
import { DistributorApplication } from "@/components/pages/distributor-application";
import { getProducts } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Distributor application",
  description: "Apply to distribute Supremo Nutrition: tell us about your business and the products you'd like to stock.",
  alternates: { canonical: "/distributor-form" },
};

export default async function DistributorFormPage() {
  const { items } = await getProducts({ pageSize: 100, sort: "name" });
  return (
    <div className="relative pb-24">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(60%_80%_at_15%_0%,rgba(255,91,31,.18),transparent_70%),radial-gradient(50%_70%_at_90%_10%,rgba(25,198,255,.12),transparent_70%)]" />
      <section className="container-x pb-10 pt-14 sm:pt-20">
        <Link href="/distributor" className="inline-flex items-center gap-1 text-sm text-mist hover:text-bone">
          <ChevronLeft className="size-4" /> Distributor programme
        </Link>
        <div className="mt-6 grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="eyebrow mb-4">Distributor application</p>
            <h1 className="h-display text-5xl sm:text-7xl">
              Let&apos;s grow <span className="spectrum-text">together.</span>
            </h1>
            <p className="mt-5 max-w-xl text-mist">
              Supremo Nutrition offers a wide range of supplements — from sports performance and protein to multivitamins and
              products that support healthy ageing, bones and joints, immunity and energy. Tell us about your business and the
              products you&apos;d like to stock.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {[
              { Icon: Clock, t: "Reply within 2 working days" },
              { Icon: Globe2, t: "Applications from every country" },
              { Icon: ShieldCheck, t: "No commitment at this stage" },
            ].map(({ Icon, t }) => (
              <li key={t} className="glass flex items-center gap-3 rounded-2xl px-4 py-3 text-sm">
                <Icon className="size-5 shrink-0 text-volt" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="container-x">
        <DistributorApplication products={items} />
      </section>
    </div>
  );
}
