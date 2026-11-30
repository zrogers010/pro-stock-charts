import { Metadata } from "next";
import { permanentRedirect, redirect } from "next/navigation";
import StockView from "./StockView";
import { formatCurrency, formatLargeNumber } from "@/lib/format";
import { siteUrl } from "@/lib/markets";
import { getAssetClassLabel } from "@/lib/asset-labels";
import { canonicalPath } from "@/lib/seo";
import { fetchStockSnapshot, getDisplayName } from "@/lib/stock-data";

export const dynamic = "force-dynamic";

function fullyDecodeSymbol(encoded: string): string {
  let current = encoded;
  let previous = "";
  let iterations = 0;
  const maxIterations = 10;
  
  while (current !== previous && iterations < maxIterations) {
    previous = current;
    try {
      current = decodeURIComponent(current);
    } catch {
      break;
    }
    iterations++;
  }
  
  return current;
}

export async function generateMetadata({
  params,
}: {
  params: { symbol: string };
}): Promise<Metadata> {
  let decodedSymbol: string;
  try {
    decodedSymbol = fullyDecodeSymbol(params.symbol);
  } catch {
    decodedSymbol = params.symbol;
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

export default function StockPage({
  params,
}: {
  params: { symbol: string };
}) {
  let decodedSymbol: string;
  try {
    decodedSymbol = fullyDecodeSymbol(params.symbol);
  } catch {
    // Malformed percent-encoding - return 404 by redirecting to a non-existent route
    // Next.js will show its 404 page
    redirect("/404-invalid-symbol");
  }
  
  const symbol = decodedSymbol.toUpperCase();
  const correctEncoded = encodeURIComponent(symbol);
  
  // Redirect if:
  // 1. params.symbol is still encoded (contains % and differs from decoded version)
  // 2. params.symbol is not uppercase
  // 3. params.symbol doesn't match the correct encoded form
  const needsRedirect = 
    (params.symbol !== decodedSymbol) || // Still encoded (e.g. %5EDJI vs ^DJI)
    (params.symbol !== correctEncoded); // Wrong case or encoding
  
  if (needsRedirect) {
    permanentRedirect(`/stock/${correctEncoded}`);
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
