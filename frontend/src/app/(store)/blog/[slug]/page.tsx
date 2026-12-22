import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, Clock } from "lucide-react";
import { ReadingProgress, ShareButtons } from "@/components/blog/article-tools";
import { BlogCard, toneFor } from "@/components/blog/blog-card";
import { ProductCard } from "@/components/product/product-card";
import { NewsletterForm } from "@/components/store/newsletter-form";
import { LogoMark } from "@/components/ui/logo";
import { Reveal } from "@/components/ui/reveal";
import { getPost } from "@/lib/queries";
import { site } from "@/lib/site";
import { formatDate } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPost(slug);
  if (!data) return { title: "Article not found" };
  const p = data.post;
  const description = (p.metaDescription || p.excerpt || "").slice(0, 160) || undefined;
  return {
    title: p.metaTitle || p.title,
    description,
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: {
      type: "article",
      title: p.title,
      description,
      images: p.coverImage ? [p.coverImage] : undefined,
      publishedTime: p.publishedAt ?? undefined,
      modifiedTime: p.updatedAt,
      authors: [p.author],
    },
  };
}

const ld = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export default async function ArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const data = await getPost(slug);
  if (!data) notFound();
  const { post, products, related } = data;
  const url = `${site.url}/blog/${post.slug}`;
  const tone = toneFor(post.category);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt ?? undefined,
    image: post.coverImage ? [`${site.url}${post.coverImage}`] : undefined,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt,
    author: { "@type": "Organization", name: post.author },
    publisher: { "@type": "Organization", name: site.name, logo: { "@type": "ImageObject", url: `${site.url}/brand/icon-512.png` } },
    mainEntityOfPage: url,
  };

  return (
    <article className="relative pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(jsonLd) }} />
      <ReadingProgress />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[560px] opacity-50" style={{ background: `radial-gradient(55% 60% at 50% 0%, ${tone}33, transparent 70%)` }} />

      <header className="container-x relative max-w-4xl pt-10 text-center sm:pt-16">
        <Reveal>
          <Link href="/blog" className="inline-flex items-center gap-2 text-sm text-mist hover:text-bone"><ArrowLeft className="size-4" /> The Journal</Link>
          {post.category && (
            <p className="mt-8">
              <Link href={`/blog?category=${encodeURIComponent(post.category)}`} className="rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: tone, background: `${tone}1f`, boxShadow: `inset 0 0 0 1px ${tone}40` }}>
                {post.category}
              </Link>
            </p>
          )}
          <h1 className="h-display mt-6 text-balance text-4xl leading-[1.04] sm:text-5xl lg:text-6xl">{post.title}</h1>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-mist">
            <span className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-full bg-white/[0.06]"><LogoMark className="h-5" /></span>
              <span className="font-semibold text-bone">{post.author}</span>
            </span>
            {post.publishedAt && <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>}
            <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {post.readingMinutes} min read</span>
          </div>
        </Reveal>
      </header>

      {post.coverImage && (
        <Reveal delay={0.1} className="container-x relative mt-12 max-w-6xl">
          <div className="relative aspect-[2/1] overflow-hidden rounded-[2rem] border border-white/[0.06] bg-iron">
            <Image src={post.coverImage} alt="" fill priority sizes="(min-width: 1200px) 1150px, 100vw" className="object-cover" />
          </div>
        </Reveal>
      )}

      <div className="container-x relative mt-14 grid max-w-6xl gap-14 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {post.excerpt && <p className="mb-10 border-l-2 pl-6 text-xl leading-relaxed text-bone" style={{ borderColor: tone }}>{post.excerpt}</p>}
          <div className="prose-article">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content}</ReactMarkdown>
          </div>
          {post.tags.length > 0 && (
            <div className="mt-12 flex flex-wrap gap-2">
              {post.tags.map((t) => <span key={t} className="rounded-full border border-white/10 px-3 py-1 text-xs text-mist">#{t}</span>)}
            </div>
          )}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8">
            <ShareButtons url={url} title={post.title} />
            <Link href="/blog" className="text-sm font-semibold text-mist hover:text-bone">More articles →</Link>
          </div>
          <p className="mt-8 rounded-2xl border border-white/[0.06] bg-graphite p-5 text-xs leading-relaxed text-smoke">
            This article is for general information only and isn&apos;t medical advice. Food supplements should not replace a varied, balanced diet and a healthy lifestyle. Speak to your GP or pharmacist before starting a supplement if you are pregnant, breastfeeding, taking medication or have a medical condition.
          </p>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          {products.length > 0 && (
            <div>
              <p className="eyebrow mb-4">Shop the article</p>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
                {products.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </div>
          )}
          <div className="card mt-6 p-6">
            <p className="font-display text-lg font-extrabold">Get the next one first</p>
            <p className="mt-2 text-sm text-mist">New articles, offers and launches — no spam.</p>
            <div className="mt-4"><NewsletterForm /></div>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="container-x mt-24 max-w-6xl">
          <h2 className="h-display text-3xl sm:text-4xl">Keep reading</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => <BlogCard key={r.id} post={r} />)}
          </div>
        </section>
      )}
    </article>
  );
}
