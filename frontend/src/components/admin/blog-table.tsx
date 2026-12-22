"use client";

import Image from "next/image";
import Link from "next/link";
import { ExternalLink, Pencil, Star, Trash2 } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { StatusBadge } from "@/components/ui/misc";
import type { BlogCard } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { useConfirm } from "./controls";
import { EmptyRow, rowClass, TableWrap, Td, Th } from "./ui";
import { useMutation } from "./use-mutation";

export function BlogTable({ posts }: { posts: BlogCard[] }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const scheduled = (p: BlogCard) => p.isPublished && p.publishedAt && new Date(p.publishedAt) > new Date();

  return (
    <>
      <TableWrap>
        <thead>
          <tr>
            <Th>Article</Th>
            <Th>Category</Th>
            <Th>Status</Th>
            <Th>Published</Th>
            <Th align="right"><span className="sr-only">Actions</span></Th>
          </tr>
        </thead>
        <tbody>
          {posts.map((p) => (
            <tr key={p.id} className={rowClass}>
              <Td>
                <Link href={`/admin/blog/${p.id}`} className="flex max-w-[min(52vw,600px)] items-center gap-3">
                  <span className="relative block h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-iron">
                    {p.coverImage && <Image src={p.coverImage} alt="" fill sizes="160px" className="object-cover" />}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5">
                      <span className="line-clamp-1 font-semibold group-hover:text-flame">{p.title}</span>
                      {p.featured && <Star className="size-3.5 shrink-0 fill-sun text-sun" aria-label="Featured" />}
                    </span>
                    <span className="block truncate font-mono text-[11px] text-smoke">/blog/{p.slug}</span>
                  </span>
                </Link>
              </Td>
              <Td className="whitespace-nowrap text-mist">{p.category ?? <span className="text-smoke">—</span>}</Td>
              <Td>
                {scheduled(p) ? <StatusBadge status="PENDING" label="Scheduled" /> : <StatusBadge status={p.isPublished ? "DELIVERED" : "VOID"} label={p.isPublished ? "Published" : "Draft"} />}
              </Td>
              <Td className="whitespace-nowrap text-mist">{p.publishedAt ? formatDate(p.publishedAt) : "—"}</Td>
              <Td align="right">
                <div className="flex justify-end gap-1">
                  {p.isPublished && !scheduled(p) && (
                    <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label="View on site"><ExternalLink className="size-4" /></a>
                  )}
                  <Link href={`/admin/blog/${p.id}`} className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label="Edit"><Pencil className="size-4" /></Link>
                  <button
                    disabled={busy === p.id}
                    onClick={async () => {
                      if (await confirm({ title: `Delete “${p.title}”?`, body: "The article will be removed from the site permanently.", confirmLabel: "Delete" }))
                        run(p.id, () => adminMutate(`/api/admin/blog/${p.id}`, "DELETE", undefined, ["/admin/blog", "/blog", `/blog/${p.slug}`, "/"]), { success: "Article deleted" });
                    }}
                    className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-danger/10 hover:text-danger"
                    aria-label="Delete"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </Td>
            </tr>
          ))}
          {posts.length === 0 && <EmptyRow colSpan={5} title="No articles yet" body="Write your first article to start the journal." />}
        </tbody>
      </TableWrap>
      {dialog}
    </>
  );
}
