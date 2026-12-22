import { ReviewsManager } from "@/components/admin/reviews-manager";
import { PageHeader } from "@/components/admin/ui";
import { Toolbar, UrlTabs } from "@/components/admin/url-controls";
import { sp } from "@/lib/admin";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { AdminReview } from "@/lib/types";

export const metadata = { title: "Reviews" };

export default async function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  await requireAdmin("content");
  const params = await searchParams;
  const state = sp(params.state) === "approved" ? "approved" : sp(params.state) === "all" ? "all" : "pending";
  const all = await api<AdminReview[]>("/api/admin/reviews");
  const pending = all.filter((r) => !r.approved);
  const rows = state === "pending" ? pending : state === "approved" ? all.filter((r) => r.approved) : all;
  return (
    <div>
      <PageHeader eyebrow="Content" title="Reviews" description="Moderate customer reviews before they appear on product pages." />
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <Toolbar>
          <UrlTabs
            param="state"
            tabs={[
              { value: "", label: "Pending", count: pending.length },
              { value: "approved", label: "Published", count: all.length - pending.length },
              { value: "all", label: "All", count: all.length },
            ]}
          />
        </Toolbar>
        <ReviewsManager reviews={rows} />
      </div>
    </div>
  );
}
