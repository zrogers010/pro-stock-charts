import { Metadata } from "next";
import { permanentRedirect, notFound } from "next/navigation";
import StockView from "./StockView";
import { formatCurrency, formatLargeNumber } from "@/lib/format";
import { siteUrl } from "@/lib/markets";
import { getAssetClassLabel } from "@/lib/asset-labels";
import { canonicalPath } from "@/lib/seo";
import { fetchStockSnapshot, getDisplayName } from "@/lib/stock-data";
import { fullyDecodeSymbol } from "@/lib/symbol";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ symbol: string }>;
}): Promise<Metadata> {
  const { symbol: routeSymbol } = await params;
  let decodedSymbol: string;
  try {
    decodedSymbol = fullyDecodeSymbol(routeSymbol);
  } catch {
    decodedSymbol = routeSymbol;
  }
  const symbol = decodedSymbol.toUpperCase();
  const snapshot = await fetchStockSnapshot(symbol);
  const quote = snapshot?.quote;
  const displayName = getDisplayName(quote);
  const assetClass = getAssetClassLabel(quote?.quoteType);
  const exchange = quote?.fullExchangeName || quote?.exchange;
  const price = quote?.regularMarketPrice
    ? ` at ${formatCurrency(quote.regularMarketPrice)}`
    : "";
  const exchangeCopy = exchange ? ` on ${exchange}` : "";

  return {
    title: `${displayName} (${symbol}) ${assetClass} Chart`,
    description: `View the ${displayName} (${symbol}) ${assetClass.toLowerCase()} chart${price}${exchangeCopy}. Free candlestick charts, price history, key statistics, market data, and news.`,
    alternates: {
      canonical: canonicalPath(`/stock/${encodeURIComponent(symbol)}`),
    },
    openGraph: {
      title: `${displayName} (${symbol}) ${assetClass} Chart`,
      description: `Free interactive ${symbol} chart with price, volume, key statistics, market data, and news.`,
      url: canonicalPath(`/stock/${encodeURIComponent(symbol)}`),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${displayName} (${symbol}) ${assetClass} Chart`,
      description: `Free interactive ${symbol} chart with price, volume, key statistics, market data, and news.`,
    },
  };
}

export default async function StockPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol: routeSymbol } = await params;
  const decodedSymbol = fullyDecodeSymbol(routeSymbol);
  const symbol = decodedSymbol.toUpperCase();
  const correctEncoded = encodeURIComponent(symbol);
  
  // Redirect only if the route parameter doesn't match the canonical encoded form.
  if (routeSymbol !== correctEncoded) {
    permanentRedirect(`/stock/${correctEncoded}`);
  }

  return <StockPageContent symbol={symbol} />;
}

async function StockPageContent({ symbol }: { symbol: string }) {
  const snapshot = await fetchStockSnapshot(symbol);
  const quote = snapshot?.quote ?? null;
  
  if (!quote) {
    notFound();
  }
  
  const summary = snapshot?.summary ?? null;
  const displayName = getDisplayName(quote);
  const assetClass = getAssetClassLabel(quote?.quoteType);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${displayName} (${symbol}) ${assetClass} Chart`,
    url: `${siteUrl}/stock/${encodeURIComponent(symbol)}`,
    description: `Free professional chart, quote data, key statistics, and news for ${displayName}.`,
    about: {
      "@type": "Thing",
      name: displayName,
      identifier: symbol,
    },
    mainEntity: {
      "@type": "Dataset",
      name: `${symbol} price history and market data`,
      description: `Price, volume, market capitalization, and chart data for ${displayName}.`,
      keywords: [
        `${symbol} ${assetClass.toLowerCase()} chart`,
        `${displayName} price`,
        `${symbol} candlestick chart`,
        `${symbol} market data`,
      ],
      creator: {
        "@type": "Organization",
        name: "ProStockCharts",
        url: siteUrl,
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <StockView
        symbol={symbol}
        initialQuote={quote}
        initialSummary={summary}
      />
    </>
  );
}
