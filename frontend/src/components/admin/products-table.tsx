"use client";

import Link from "next/link";
import { Pencil, Star, Trash2 } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import type { ProductCardData } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";
import { Toggle, useConfirm } from "./controls";
import { AdminThumb } from "./thumb";
import { EmptyRow, rowClass, TableWrap, Td, Th } from "./ui";
import { useMutation } from "./use-mutation";

const REVALIDATE = ["/admin/products", "/shop", "/"];

export function ProductsTable({ products }: { products: ProductCardData[] }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();

  return (
    <>
      <TableWrap>
        <thead>
          <tr>
            <Th>Product</Th>
            <Th>Category</Th>
            <Th align="right">Price</Th>
            <Th align="right">Stock</Th>
            <Th>Variants</Th>
            <Th align="center">Active</Th>
            <Th align="right">
              <span className="sr-only">Actions</span>
            </Th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const low = p.totalStock > 0 && p.totalStock <= 20;
            return (
              <tr key={p.id} className={rowClass}>
                <Td>
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                    <AdminThumb src={p.image} alt={p.name} size={48} className="transition-transform duration-300 group-hover:scale-105" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate font-semibold group-hover:text-flame">{p.name}</span>
                        {p.featured && <Star className="size-3.5 shrink-0 fill-sun text-sun" aria-label="Featured" />}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-smoke">
                        {p.defaultVariant?.sku ?? p.slug}
                        {p.badge && <span className="ml-2 rounded bg-flame/15 px-1.5 py-px font-sans text-[10px] font-bold uppercase text-flame">{p.badge}</span>}
                      </span>
                    </span>
                  </Link>
                </Td>
                <Td className="text-mist">{p.category?.name ?? <span className="text-smoke">Uncategorised</span>}</Td>
                <Td align="right">
                  {p.variantCount > 1 && <span className="mr-1 text-[11px] text-smoke">from</span>}
                  <span className="font-semibold">{formatPrice(p.price)}</span>
                  {p.compareAtPrice && p.compareAtPrice > p.price && (
                    <s className="ml-1.5 text-[11.5px] text-smoke">{formatPrice(p.compareAtPrice)}</s>
                  )}
                </Td>
                <Td align="right">
                  <span className={cn("font-semibold", p.totalStock <= 0 ? "text-danger" : low ? "text-warning" : "text-bone")}>
                    {p.totalStock <= 0 ? "Out" : p.totalStock}
                  </span>
                </Td>
                <Td>
                  <span className="text-mist">{p.variantCount} variant{p.variantCount === 1 ? "" : "s"}</span>
                  {(p.flavours.length > 0 || p.sizes.length > 0) && (
                    <span className="block max-w-[200px] truncate text-[11.5px] text-smoke">{[...p.flavours, ...p.sizes].join(" · ")}</span>
                  )}
                </Td>
                <Td align="center">
                  <div className="inline-flex">
                    <Toggle
                      size="sm"
                      checked={p.isActive}
                      disabled={busy === p.id}
                      onChange={() =>
                        run(p.id, () => adminMutate(`/api/admin/products/${p.id}/status`, "PATCH", undefined, REVALIDATE), {
                          success: p.isActive ? `${p.name} hidden from the store` : `${p.name} is live`,
                        })
                      }
                    />
                  </div>
                </Td>
                <Td align="right">
                  <div className="flex justify-end gap-1">
                    <Link href={`/admin/products/${p.id}`} className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label={`Edit ${p.name}`}>
                      <Pencil className="size-4" />
                    </Link>
                    <button
                      className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-danger/10 hover:text-danger"
                      aria-label={`Delete ${p.name}`}
                      onClick={async () => {
                        const ok = await confirm({
                          title: "Delete product?",
                          body: `${p.name} will be removed. Products with past orders are archived (hidden) instead, to keep order history intact.`,
                        });
                        if (ok) run(p.id, () => adminMutate(`/api/admin/products/${p.id}`, "DELETE", undefined, REVALIDATE), { success: "Product removed" });
                      }}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </Td>
              </tr>
            );
          })}
          {!products.length && <EmptyRow colSpan={7} title="No products found" body="Try a different search or filter." />}
        </tbody>
      </TableWrap>
      {dialog}
    </>
  );
}
