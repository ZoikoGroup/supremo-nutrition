import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplicationActions } from "@/components/admin/application-actions";
import { KeyVal, PageHeader, Panel } from "@/components/admin/ui";
import { ProductImage } from "@/components/ui/product-image";
import { ApiError, api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { PageOf, PartnerApplication, ProductCardData } from "@/lib/types";
import { STATUS_TONE, cn, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Partner application" };

export default async function ApplicationPage({ params }: PageProps<"/admin/applications/[id]">) {
  await requireAdmin("messages");
  const { id } = await params;
  let a: PartnerApplication;
  try {
    a = await api<PartnerApplication>(`/api/admin/applications/${encodeURIComponent(id)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const slugs = a.products.map((p) => p.slug);
  const images = slugs.length
    ? (await api<PageOf<ProductCardData>>("/api/products", { query: { pageSize: 100 }, auth: false })).items
    : [];
  const image = new Map(images.map((p) => [p.slug, p.image]));
  const units = a.products.reduce((s, p) => s + p.quantity, 0);

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/applications", label: "Partner applications" }}
        eyebrow={`${a.kind === "INTRODUCER" ? "Introducer" : "Distributor"} application · ${a.reference}`}
        title={a.companyName}
        description={<>Received {formatDateTime(a.createdAt)} · <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold uppercase", STATUS_TONE[a.status])}>{a.status}</span></>}
      />
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_380px]">
        <div className="grid gap-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Company">
              <KeyVal label="Business type">{a.businessType}</KeyVal>
              <KeyVal label="Email"><a href={`mailto:${a.companyEmail}`} className="hover:text-flame">{a.companyEmail}</a></KeyVal>
              <KeyVal label="Phone"><a href={`tel:${a.companyPhone}`} className="hover:text-flame">{a.companyPhone}</a></KeyVal>
              {a.website && <KeyVal label="Website"><a href={a.website} target="_blank" rel="noreferrer noopener" className="hover:text-flame">{a.website.replace(/^https?:\/\//, "")}</a></KeyVal>}
              <KeyVal label="Address">
                <span className="block">{a.address}</span>
                <span className="block">{a.city} {a.postCode}</span>
                <span className="block">{a.country}</span>
              </KeyVal>
            </Panel>
            <Panel title="Contact person">
              <KeyVal label="Name">{a.contactPerson}</KeyVal>
              <KeyVal label="Position">{a.position}</KeyVal>
              {a.email && <KeyVal label="Email"><a href={`mailto:${a.email}`} className="hover:text-flame">{a.email}</a></KeyVal>}
              {a.phone && <KeyVal label="Phone"><a href={`tel:${a.phone}`} className="hover:text-flame">{a.phone}</a></KeyVal>}
            </Panel>
          </div>
          <Panel title="Products of interest" description={a.products.length ? `${a.products.length} product${a.products.length === 1 ? "" : "s"} · ${units} units (indicative)` : undefined} bodyClassName="p-0">
            {a.products.length === 0 ? (
              <p className="p-5 text-sm text-smoke">No products selected.</p>
            ) : (
              <ul className="divide-y divide-white/[0.05]">
                {a.products.map((p) => (
                  <li key={p.slug} className="flex items-center gap-4 px-5 py-3">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-iron">
                      <ProductImage src={image.get(p.slug)} alt="" fill sizes="48px" className="p-1" />
                    </span>
                    <Link href={`/product/${p.slug}`} target="_blank" className="min-w-0 flex-1 truncate text-[13.5px] font-semibold hover:text-flame">{p.name ?? p.slug}</Link>
                    <span className="font-display text-lg font-black tabular-nums">× {p.quantity}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {a.comments && (
            <Panel title="Comments">
              <p className="whitespace-pre-line text-[14px] leading-relaxed text-mist">{a.comments}</p>
            </Panel>
          )}
        </div>
        <ApplicationActions application={a} />
      </div>
    </div>
  );
}
