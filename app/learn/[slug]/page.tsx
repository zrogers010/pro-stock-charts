import Header from "@/components/Header";
import { educationArticles, getEducationArticle } from "@/lib/education";
import { coreAssets, siteUrl } from "@/lib/markets";
import { canonicalPath } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  return educationArticles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getEducationArticle(slug);
  if (!article) return {};

  return {
    title: article.title,
    description: article.description,
    alternates: {
      canonical: canonicalPath(`/learn/${article.slug}`),
    },
    openGraph: {
      title: article.title,
      description: article.description,
      url: canonicalPath(`/learn/${article.slug}`),
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.description,
    },
  };
}

export default async function LearnArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getEducationArticle(slug);
  if (!article) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    url: `${siteUrl}/learn/${article.slug}`,
    author: {
      "@type": "Organization",
      name: "ProStockCharts",
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "ProStockCharts",
      url: siteUrl,
    },
  };

  return (
    <div className="min-h-screen">
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Link
          href="/"
          className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
        >
          Back to charts
        </Link>
        <div className="mt-6 mb-10">
          <div className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-3">
            {article.readTime}
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-4">
            {article.title}
          </h1>
          <p className="text-lg text-zinc-400 leading-relaxed">
            {article.description}
          </p>
        </div>

        <div className="space-y-8">
          {article.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-2xl font-semibold text-white tracking-tight mb-3">
                {section.heading}
              </h2>
              <p className="text-zinc-400 leading-relaxed">{section.body}</p>
            </section>
          ))}
        </div>

        <section className="mt-12 border-t border-zinc-800/60 pt-8">
          <h2 className="text-2xl font-semibold text-white tracking-tight mb-3">
            Practice with real charts
          </h2>
          <p className="text-zinc-400 leading-relaxed mb-4">
            Apply the concepts on live market pages with source and delay
            disclosures. These links point to selected public chart pages rather
            than generated ticker spam.
          </p>
          <div className="flex flex-wrap gap-2">
            {coreAssets.slice(0, 6).map((asset) => (
              <Link
                key={asset.symbol}
                href={`/stock/${asset.symbol}`}
                className="rounded-lg border border-zinc-800/70 bg-zinc-900/50 px-3 py-2 text-sm font-medium text-zinc-300 hover:border-zinc-700 hover:text-white"
              >
                {asset.symbol} chart
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
