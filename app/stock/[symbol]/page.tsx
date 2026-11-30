import { Metadata } from "next";
import { redirect } from "next/navigation";
import StockView from "./StockView";
import { formatCurrency, formatLargeNumber } from "@/lib/format";
import { siteUrl } from "@/lib/markets";
import { getAssetClassLabel } from "@/lib/asset-labels";
import { canonicalPath } from "@/lib/seo";
import { fetchStockSnapshot, getDisplayName } from "@/lib/stock-data";

export const revalidate = 60;
export const fetchCache = "force-no-store";

export async function generateMetadata({
  params,
}: {
  params: { symbol: string };
}): Promise<Metadata> {
  const symbol = decodeURIComponent(params.symbol).toUpperCase();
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

export default function StockPage({
  params,
}: {
  params: { symbol: string };
}) {
  let decodedSymbol: string;
  try {
    decodedSymbol = decodeURIComponent(params.symbol);
  } catch {
    // Malformed percent-encoding
    redirect("/");
  }
  
  const symbol = decodedSymbol.toUpperCase();
  
  // Redirect double-encoded URLs (e.g. %255EDJI -> %5EDJI) and non-uppercase
  if (params.symbol !== encodeURIComponent(symbol)) {
    redirect(`/stock/${encodeURIComponent(symbol)}`);
  }

  return <StockPageContent symbol={symbol} />;
}

async function StockPageContent({ symbol }: { symbol: string }) {
  const snapshot = await fetchStockSnapshot(symbol);
  const quote = snapshot?.quote ?? null;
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
