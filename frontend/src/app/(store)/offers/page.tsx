import type { Metadata } from "next";
import { BadgePercent, Clock, Truck } from "lucide-react";
import { CopyCode } from "@/components/store/copy-code";
import { ButtonLink } from "@/components/ui/button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";
import { getOffers } from "@/lib/queries";
import { formatDate, formatPrice } from "@/lib/utils";
import type { Offer } from "@/lib/types";

export const metadata: Metadata = {
  title: "Offers & discount codes",
  description: "Current Supremo Nutrition discount codes and promotions — save on creatine, BCAAs, vitamins and more.",
  alternates: { canonical: "/offers" },
};

const headline = (o: Offer) =>
  o.type === "PERCENT" ? `${o.value}% off` : o.type === "FIXED" ? `${formatPrice(o.value)} off` : "Free delivery";

export default async function OffersPage() {
  const offers = await getOffers().catch(() => []);
  return (
    <div className="relative overflow-hidden pb-24">
      <div aria-hidden className="spectrum pointer-events-none absolute -top-40 left-1/2 size-[640px] -translate-x-1/2 rounded-full opacity-20 blur-[140px]" />
      <div className="container-x relative pt-16 text-center sm:pt-24">
        <Reveal>
          <p className="eyebrow">Offers</p>
          <h1 className="h-display mt-4 text-5xl sm:text-7xl">Stack more. <span className="spectrum-text">Save more.</span></h1>
          <p className="mx-auto mt-6 max-w-xl text-mist">Copy a code and apply it in your bag. One code per order.</p>
        </Reveal>
      </div>
      <div className="container-x relative mt-14">
        {offers.length === 0 ? (
          <p className="text-center text-mist">No live offers right now — join our newsletter to hear about the next one first.</p>
        ) : (
          <Stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {offers.map((o) => (
              <StaggerItem key={o.code}>
                <article className="spectrum-border group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] p-7">
                  <div className="flex items-center justify-between">
                    <span className="grid size-11 place-items-center rounded-2xl bg-white/[0.06]">
                      {o.type === "FREE_SHIPPING" ? <Truck className="size-5 text-cyan" /> : <BadgePercent className="size-5 text-flame" />}
                    </span>
                    {o.firstOrderOnly && <span className="rounded-full bg-berry/15 px-3 py-1 text-[11px] font-bold text-berry">First order</span>}
                  </div>
                  <h2 className="h-display mt-6 text-4xl">{headline(o)}</h2>
                  <p className="mt-2 flex-1 text-sm text-mist">{o.description}</p>
                  <ul className="mt-5 space-y-1 text-xs text-smoke">
                    {o.minOrder > 0 && <li>Minimum order {formatPrice(o.minOrder)}</li>}
                    {o.maxDiscount && <li>Up to {formatPrice(o.maxDiscount)} off</li>}
                    {o.expiresAt && <li className="flex items-center gap-1"><Clock className="size-3" /> Ends {formatDate(o.expiresAt)}</li>}
                  </ul>
                  <CopyCode code={o.code} />
                </article>
              </StaggerItem>
            ))}
          </Stagger>
        )}
        <div className="mt-14 text-center">
          <ButtonLink href="/shop" size="lg">Start shopping</ButtonLink>
        </div>
      </div>
    </div>
  );
}
