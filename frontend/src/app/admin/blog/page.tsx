import { Plus } from "lucide-react";
import { BlogTable } from "@/components/admin/blog-table";
import { PageHeader } from "@/components/admin/ui";
import { Pagination, Toolbar, UrlSearch, UrlTabs } from "@/components/admin/url-controls";
import { ButtonLink } from "@/components/ui/button";
import { pageNum, sp } from "@/lib/admin";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { BlogCard, PageOf } from "@/lib/types";

export const metadata = { title: "Blog" };

const PAGE_SIZE = 20;

export default async function AdminBlogPage({ searchParams }: PageProps<"/admin/blog">) {
  await requireAdmin("content");
  const params = await searchParams;
  const q = sp(params.q);
  const [data, all, published] = await Promise.all([
    api<PageOf<BlogCard>>("/api/admin/blog", { query: { q, state: sp(params.state), page: pageNum(params.page), pageSize: PAGE_SIZE } }),
    api<PageOf<BlogCard>>("/api/admin/blog", { query: { q, pageSize: 1 } }),
    api<PageOf<BlogCard>>("/api/admin/blog", { query: { q, state: "published", pageSize: 1 } }),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Content"
        title="Blog"
        description="Journal articles — written in Markdown, with products to shop alongside."
        actions={
          <ButtonLink href="/admin/blog/new" size="sm">
            <Plus className="size-4" /> New article
          </ButtonLink>
        }
      />
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <Toolbar>
          <UrlTabs
            param="state"
            tabs={[
              { value: "", label: "All", count: all.total },
              { value: "published", label: "Published", count: published.total },
              { value: "draft", label: "Drafts", count: all.total - published.total },
            ]}
          />
          <div className="flex flex-1 justify-end">
            <UrlSearch placeholder="Search titles…" className="sm:w-72" />
          </div>
        </Toolbar>
        <BlogTable posts={data.items} />
        <Pagination page={data.page} pageSize={data.pageSize} total={data.total} />
      </div>
    </div>
  );
}
