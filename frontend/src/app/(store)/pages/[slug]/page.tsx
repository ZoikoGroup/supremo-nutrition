import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getPage } from "@/lib/queries";
import { policyLinks } from "@/lib/site";
import { cn, formatDate } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/pages/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) return { title: "Page not found" };
  return { title: page.title, description: page.metaDescription ?? undefined, alternates: { canonical: `/pages/${slug}` } };
}

export default async function CmsPage({ params }: PageProps<"/pages/[slug]">) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();
  const isPolicy = policyLinks.some((l) => l.href === `/pages/${slug}`);

  return (
    <div className="container-x py-16 sm:py-24">
      <div className={cn("grid gap-12", isPolicy && "lg:grid-cols-[220px_1fr]")}>
        {isPolicy && (
          <nav aria-label="Policies" className="lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow mb-4">Policies</p>
            <ul className="flex flex-wrap gap-2 lg:flex-col">
              {policyLinks.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className={cn("block rounded-full px-4 py-2 text-sm transition-colors", l.href === `/pages/${slug}` ? "bg-bone font-semibold text-night" : "text-mist hover:bg-white/[0.05] hover:text-bone")}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <article className="max-w-3xl">
          <h1 className="h-display text-4xl sm:text-6xl">{page.title}</h1>
          <p className="mt-4 text-xs text-smoke">Last updated {formatDate(page.updatedAt)}</p>
          <div className="prose-sn mt-10">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{page.content}</ReactMarkdown>
          </div>
        </article>
      </div>
    </div>
  );
}
