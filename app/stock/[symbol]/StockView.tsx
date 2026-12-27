"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Header from "@/components/Header";
import { trackEvent } from "@/lib/analytics";
import {
  formatCurrency,
  formatLargeNumber,
  formatPercent,
  formatNumber,
  formatDateTime,
  timeAgo,
} from "@/lib/format";
import { getAssetClassLabel } from "@/lib/asset-labels";
import { getRelatedAssets } from "@/lib/markets";
import { calculatorPages } from "@/lib/options/pages";
import { getQuoteDisplayState } from "@/lib/quote-display";
import type { QuoteData, SummaryData } from "@/lib/stock-data";

const StockChart = dynamic(() => import("@/components/StockChartEnhanced"), {
  ssr: false,
  loading: () => <StockChartShell />,
});

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface NewsArticle {
  title: string;
  link: string;
  publisher: string;
  publishedAt: string | null;
  thumbnail: string | null;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function StockView({
  symbol,
  initialQuote = null,
  initialSummary = null,
}: {
  symbol: string;
  initialQuote?: QuoteData | null;
  initialSummary?: SummaryData | null;
}) {
  const [quote, setQuote] = useState<QuoteData | null>(initialQuote);
  const [summary, setSummary] = useState<SummaryData | null>(initialSummary);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [isLoading, setIsLoading] = useState(!initialQuote);
  const [error, setError] = useState<string | null>(null);
  const [watchlist, setWatchlist] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(!initialQuote);
    setError(null);

    const quoteRequest = initialQuote
      ? Promise.resolve({ quote: initialQuote, summary: initialSummary })
      : fetch(`/api/quote/${symbol}`).then((r) => r.json());

    Promise.all([
      quoteRequest,
      fetch(`/api/news/${symbol}`).then((r) => r.json()),
    ])
      .then(([quoteData, newsData]) => {
        if (cancelled) return;
        if ("error" in quoteData && quoteData.error) {
          setError("Could not find stock data for this symbol.");
          return;
        }
        setQuote(quoteData.quote);
        setSummary(quoteData.summary);
        setNews(newsData.news || []);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load stock data.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [symbol, initialQuote, initialSummary]);

  useEffect(() => {
    trackEvent("stock_page_view", {
      symbol,
      quote_type: initialQuote?.quoteType,
    });

    const storedWatchlist = JSON.parse(
      window.localStorage.getItem("psc_watchlist") || "[]"
    ) as string[];
    setWatchlist(storedWatchlist);

    const recents = JSON.parse(
      window.localStorage.getItem("psc_recent_symbols") || "[]"
    ) as string[];
    const nextRecents = [
      symbol,
      ...recents.filter((item) => item !== symbol),
    ].slice(0, 8);
    window.localStorage.setItem(
      "psc_recent_symbols",
      JSON.stringify(nextRecents)
    );
  }, [symbol, initialQuote?.quoteType]);

  /* Loading state */
  if (isLoading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton />
        </div>
      </div>
    );
  }

  /* Error state */
  if (error || !quote) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
          <div className="text-5xl mb-4">📉</div>
          <h2 className="text-xl font-semibold text-white mb-2">
            Symbol Not Found
          </h2>
          <p className="text-zinc-400 max-w-sm mx-auto">
            {error || `We couldn't find data for "${symbol}".`}
          </p>
        </div>
      </div>
    );
  }

  const isPositive = (getQuoteDisplayState(quote).change ?? 0) >= 0;
  const changeColor = isPositive ? "text-emerald-400" : "text-red-400";
  const changeBg = isPositive ? "bg-emerald-400/10" : "bg-red-400/10";
  const profile = summary?.assetProfile;
  const detail = summary?.summaryDetail;
  const financial = summary?.financialData;
  const keyStats = summary?.defaultKeyStatistics;

  const quoteType = quote.quoteType || "EQUITY";
  const assetClass = getAssetClassLabel(quoteType);
  const isCrypto = quoteType === "CRYPTOCURRENCY";
  const isFuture = quoteType === "FUTURE" || quoteType === "COMMODITY";
  const isEquityLike = !isCrypto && !isFuture;
  const displayName = quote.longName || quote.shortName || symbol;
  const relatedAssets = getRelatedAssets(symbol);
  const isWatchlisted = watchlist.includes(symbol);
  const disclosure = getQuoteDisclosure(quote);
  const quoteState = getQuoteDisplayState(quote);
  const researchCards = getResearchCards(assetClass, displayName, symbol);
  const dataDefinitions = getDataDefinitions({
    assetClass,
    isCrypto,
    isEquityLike,
    isFuture,
  });

  const toggleWatchlist = () => {
    const nextWatchlist = isWatchlisted
      ? watchlist.filter((item) => item !== symbol)
      : [symbol, ...watchlist].slice(0, 30);
    setWatchlist(nextWatchlist);
    window.localStorage.setItem("psc_watchlist", JSON.stringify(nextWatchlist));
    trackEvent(isWatchlisted ? "watchlist_remove" : "watchlist_add", {
      symbol,
    });
  };

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* ── Quote Header ─────────────────────────────────────── */}
        <div className="mb-6">
          <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {displayName} ({symbol}) {assetClass} Chart
            </h1>
            {(isCrypto || isFuture) && (
              <AssetTypeBadge type={quoteType} />
            )}
            {quote.fullExchangeName && (
              <span className="text-[10px] text-zinc-500 bg-zinc-800/80 px-2 py-0.5 rounded-full font-medium uppercase tracking-wide">
                {quote.fullExchangeName}
              </span>
            )}
          </div>
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="text-4xl font-bold text-white tracking-tight">
              {formatCurrency(quoteState.price)}
            </span>
            {quoteState.price != null && quoteState.change != null && (
              <span
                className={`text-base font-semibold ${changeColor} ${changeBg} px-2.5 py-1 rounded-lg`}
              >
                {(quoteState.change >= 0) ? "+" : ""}
                {quoteState.change.toFixed(2)} (
                {(quoteState.change >= 0) ? "+" : ""}
                {quoteState.changePercent?.toFixed(2)}%)
              </span>
            )}
            {quoteState.label !== "Regular" && quoteState.label !== "—" && (
              <span className="text-sm font-medium text-zinc-400 bg-zinc-800/50 px-2.5 py-1 rounded-lg">
                {quoteState.label}
              </span>
            )}
            <button
              onClick={toggleWatchlist}
              className={`text-xs font-semibold rounded-lg px-3 py-1.5 transition-colors ${
                isWatchlisted
                  ? "bg-blue-500/15 text-blue-300"
                  : "bg-zinc-800/60 text-zinc-400 hover:text-white"
              }`}
            >
              {isWatchlisted ? "In Watchlist" : "Add Watchlist"}
            </button>
          </div>
          <p className="text-sm text-zinc-500 mt-3 max-w-3xl">
            View the {displayName} {assetClass.toLowerCase()} chart with market data, key
            statistics, volume, financial metrics, latest news, and exportable
            historical data.
          </p>
          <div className="mt-4 grid gap-2 text-xs text-zinc-500 sm:grid-cols-3">
            <DisclosureItem label="Source" value={disclosure.source} />
            <DisclosureItem label="Quote Time" value={quoteState.timestamp} suppressHydration />
            <DisclosureItem label="Delay" value={disclosure.delay} />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-zinc-600 max-w-4xl">
            Market data is for research and educational use only, not
            investment advice. Quotes may be delayed depending on the source and
            exchange; verify important prices with your broker or data provider.
          </p>
        </div>

        {/* ── Chart ────────────────────────────────────────────── */}
        <div className="mb-8">
          <StockChart symbol={symbol} />
        </div>

        <section className="mb-8 grid gap-4 lg:grid-cols-3">
          {researchCards.map((card) => (
            <div
              key={card.title}
              className="bg-zinc-900/35 border border-zinc-800/40 rounded-2xl p-5"
            >
              <h2 className="text-sm font-semibold text-white tracking-tight mb-2">
                {card.title}
              </h2>
              <p className="text-sm text-zinc-500 leading-relaxed">
                {card.body}
              </p>
            </div>
          ))}
        </section>

        {(quote.quoteType === "EQUITY" || quote.quoteType === "ETF") && (
          <section aria-labelledby="stock-options-research" className="mb-8 rounded-2xl border border-zinc-800/40 bg-zinc-900/35 p-5">
            <h2 id="stock-options-research" className="text-sm font-semibold text-white">Options calculators</h2>
            <p className="mt-2 text-sm text-zinc-400">Model hypothetical trades with your own inputs. No option quotes are loaded from this chart.</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-blue-300">
              <Link className="underline underline-offset-4" href={calculatorPages.put.path}>Cash-secured put calculator</Link>
              <Link className="underline underline-offset-4" href={calculatorPages.call.path}>Covered call calculator</Link>
            </div>
          </section>
        )}

        {/* ── Stats + Company ──────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Key Statistics */}
          <div className="lg:col-span-1 bg-zinc-900/40 border border-zinc-800/40 rounded-2xl p-5">
            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
              Key Statistics
            </h2>
            <div className="space-y-0">
              <StatRow
                label="Previous Close"
                value={formatCurrency(quote.regularMarketPreviousClose)}
              />
              <StatRow
                label="Open"
                value={formatCurrency(quote.regularMarketOpen)}
              />
              <StatRow
                label="Day Range"
                value={`${formatCurrency(quote.regularMarketDayLow)} — ${formatCurrency(quote.regularMarketDayHigh)}`}
              />
              <StatRow
                label="52 Wk Range"
                value={`${formatCurrency(quote.fiftyTwoWeekLow)} — ${formatCurrency(quote.fiftyTwoWeekHigh)}`}
              />
              <StatRow
                label="Volume"
                value={formatNumber(quote.regularMarketVolume)}
              />
              <StatRow
                label="Avg Volume"
                value={formatNumber(quote.averageDailyVolume3Month)}
              />
              {quote.marketCap != null && (
                <StatRow
                  label="Market Cap"
                  value={formatLargeNumber(quote.marketCap)}
                />
              )}
              {isCrypto && quote.circulatingSupply != null && (
                <StatRow
                  label="Circulating Supply"
                  value={formatLargeNumber(quote.circulatingSupply)}
                />
              )}
              {isCrypto && (quote.volume24Hr != null || quote.volumeAllCurrencies != null) && (
                <StatRow
                  label="24h Volume"
                  value={formatLargeNumber(quote.volume24Hr ?? quote.volumeAllCurrencies)}
                />
              )}
              {isEquityLike && (
                <>
                  <StatRow
                    label="P/E (TTM)"
                    value={detail?.trailingPE?.toFixed(2)}
                  />
                  <StatRow
                    label="P/E (Fwd)"
                    value={detail?.forwardPE?.toFixed(2)}
                  />
                  <StatRow
                    label="EPS (TTM)"
                    value={
                      keyStats?.trailingEps != null
                        ? `$${keyStats.trailingEps.toFixed(2)}`
                        : undefined
                    }
                  />
                  <StatRow
                    label="Dividend Yield"
                    value={
                      detail?.dividendYield != null
                        ? formatPercent(detail.dividendYield)
                        : undefined
                    }
                  />
                </>
              )}
              <StatRow label="Beta" value={detail?.beta?.toFixed(2)} />
              <StatRow
                label="50 Day Avg"
                value={formatCurrency(detail?.fiftyDayAverage)}
              />
              <StatRow
                label="200 Day Avg"
                value={formatCurrency(detail?.twoHundredDayAverage)}
              />
              {isEquityLike && (
                <>
                  <StatRow
                    label="Shares Out"
                    value={
                      keyStats?.sharesOutstanding != null
                        ? formatLargeNumber(keyStats.sharesOutstanding)
                        : undefined
                    }
                  />
                  <StatRow
                    label="PEG Ratio"
                    value={keyStats?.pegRatio?.toFixed(2)}
                  />
                  <StatRow
                    label="Price/Book"
                    value={keyStats?.priceToBook?.toFixed(2)}
                  />
                </>
              )}
            </div>
          </div>

          {/* Right column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Financial Metrics */}
            {financial && (
              <div className="bg-zinc-900/40 border border-zinc-800/40 rounded-2xl p-5">
                <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
                  Financial Metrics
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {financial.totalRevenue != null && (
                    <MetricCard
                      label="Revenue"
                      value={formatLargeNumber(financial.totalRevenue)}
                    />
                  )}
                  {financial.revenueGrowth != null && (
                    <MetricCard
                      label="Revenue Growth"
                      value={formatPercent(financial.revenueGrowth)}
                    />
                  )}
                  {financial.grossMargins != null && (
                    <MetricCard
                      label="Gross Margin"
                      value={formatPercent(financial.grossMargins)}
                    />
                  )}
                  {financial.operatingMargins != null && (
                    <MetricCard
                      label="Operating Margin"
                      value={formatPercent(financial.operatingMargins)}
                    />
                  )}
                  {financial.profitMargins != null && (
                    <MetricCard
                      label="Profit Margin"
                      value={formatPercent(financial.profitMargins)}
                    />
                  )}
                  {financial.returnOnEquity != null && (
                    <MetricCard
                      label="Return on Equity"
                      value={formatPercent(financial.returnOnEquity)}
                    />
                  )}
                  {financial.totalCash != null && (
                    <MetricCard
                      label="Total Cash"
                      value={formatLargeNumber(financial.totalCash)}
                    />
                  )}
                  {financial.totalDebt != null && (
                    <MetricCard
                      label="Total Debt"
                      value={formatLargeNumber(financial.totalDebt)}
                    />
                  )}
                  {financial.freeCashflow != null && (
                    <MetricCard
                      label="Free Cash Flow"
                      value={formatLargeNumber(financial.freeCashflow)}
                    />
                  )}
                  {financial.targetMeanPrice != null && (
                    <MetricCard
                      label="Analyst Target"
                      value={formatCurrency(financial.targetMeanPrice)}
                    />
                  )}
                  {financial.recommendationKey && (
                    <MetricCard
                      label="Analyst Consensus"
                      value={formatConsensusLabel(financial.recommendationKey)}
                      accent
                    />
                  )}
                  {financial.numberOfAnalystOpinions != null && (
                    <MetricCard
                      label="Analyst Opinions"
                      value={financial.numberOfAnalystOpinions.toString()}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Company Profile */}
            {profile && (
              <div className="bg-zinc-900/40 border border-zinc-800/40 rounded-2xl p-5">
                <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
                  About {quote.shortName || symbol}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 mb-4">
                  {profile.sector && (
                    <InfoItem label="Sector" value={profile.sector} />
                  )}
                  {profile.industry && (
                    <InfoItem label="Industry" value={profile.industry} />
                  )}
                  {profile.fullTimeEmployees != null && (
                    <InfoItem
                      label="Employees"
                      value={formatNumber(profile.fullTimeEmployees)}
                    />
                  )}
                  {profile.city && (
                    <InfoItem
                      label="Headquarters"
                      value={[profile.city, profile.state, profile.country]
                        .filter(Boolean)
                        .join(", ")}
                    />
                  )}
                  {profile.website && (
                    <div>
                      <div className="text-[11px] text-zinc-500 mb-0.5">
                        Website
                      </div>
                      <a
                        href={profile.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
                      >
                        {profile.website.replace(/^https?:\/\/(www\.)?/, "")}
                      </a>
                    </div>
                  )}
                  {profile.companyOfficers?.[0] && (
                    <InfoItem
                      label="CEO"
                      value={profile.companyOfficers[0].name}
                    />
                  )}
                </div>
                {profile.longBusinessSummary && (
                  <p className="text-sm text-zinc-400 leading-relaxed line-clamp-4">
                    {profile.longBusinessSummary}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── News ─────────────────────────────────────────────── */}
        {news.length > 0 && (
          <div className="mb-12">
            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
              Latest News
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {news.map((article, i) => (
                <a
                  key={i}
                  href={article.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent("news_click", {
                      symbol,
                      publisher: article.publisher,
                    })
                  }
                  className="bg-zinc-900/40 border border-zinc-800/40 rounded-2xl p-4 hover:bg-zinc-800/40 hover:border-zinc-700/50 transition-all group flex gap-4"
                >
                  {article.thumbnail && (
                    <img
                      src={article.thumbnail}
                      alt=""
                      className="w-20 h-20 object-cover rounded-xl flex-shrink-0 bg-zinc-800"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-zinc-200 group-hover:text-blue-400 transition-colors line-clamp-2 mb-1.5">
                      {article.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-zinc-600">
                      {article.publisher && <span>{article.publisher}</span>}
                      {article.publishedAt && (
                        <>
                          <span className="text-zinc-700">·</span>
                          <span suppressHydrationWarning>{timeAgo(article.publishedAt)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {relatedAssets.length > 0 && (
          <section className="mb-12">
            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
              Related Charts
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {relatedAssets.map((asset) => (
                <Link
                  key={asset.symbol}
                  href={`/stock/${asset.symbol}`}
                  className="bg-zinc-900/40 border border-zinc-800/40 rounded-xl px-4 py-3 hover:bg-zinc-800/40 hover:border-zinc-700/50 transition-all"
                >
                  <div className="text-sm font-semibold text-white">
                    {asset.symbol}
                  </div>
                  <div className="text-xs text-zinc-500 truncate mt-1">
                    {asset.name}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="mb-12 grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 bg-zinc-900/35 border border-zinc-800/40 rounded-2xl p-5">
            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
              Data Definitions
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {dataDefinitions.map((item) => (
                <div key={item.term}>
                  <h3 className="text-sm font-semibold text-white mb-1">
                    {item.term}
                  </h3>
                  <p className="text-sm text-zinc-500 leading-relaxed">
                    {item.definition}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-zinc-900/35 border border-zinc-800/40 rounded-2xl p-5">
            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
              Continue Learning
            </h2>
            <div className="space-y-3">
              {learnLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="block rounded-xl border border-zinc-800/50 bg-zinc-900/40 px-4 py-3 hover:border-zinc-700 hover:bg-zinc-800/40"
                >
                  <div className="text-sm font-semibold text-white">
                    {item.title}
                  </div>
                  <div className="mt-1 text-xs leading-relaxed text-zinc-500">
                    {item.description}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function StatRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-zinc-800/30 last:border-0">
      <span className="text-[13px] text-zinc-500">{label}</span>
      <span className="text-[13px] text-white font-medium tabular-nums">
        {value ?? "—"}
      </span>
    </div>
  );
}

function MetricCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="bg-zinc-800/25 rounded-xl px-4 py-3">
      <div className="text-[11px] text-zinc-500 mb-1">{label}</div>
      <div
        className={`text-sm font-semibold ${accent ? "text-blue-400" : "text-white"}`}
      >
        {value}
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] text-zinc-500 mb-0.5">{label}</div>
      <div className="text-sm text-white font-medium">{value}</div>
    </div>
  );
}

function StockChartShell() {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800/40 bg-zinc-900/40">
      <div className="flex flex-col gap-3 px-4 pb-2 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1">
          {["1D", "5D", "1M", "3M", "6M", "1Y", "5Y"].map((label) => (
            <div
              key={label}
              className="h-7 w-10 rounded-lg bg-zinc-800/50"
              aria-hidden="true"
            />
          ))}
        </div>
        <div className="flex gap-2">
          <div className="h-7 w-20 rounded-lg bg-zinc-800/50" />
          <div className="h-7 w-24 rounded-lg bg-zinc-800/50" />
        </div>
      </div>
      <div className="relative h-[480px] border-t border-zinc-800/30">
        <div className="absolute inset-x-6 top-8 h-px bg-zinc-800/50" />
        <div className="absolute inset-x-6 top-28 h-px bg-zinc-800/40" />
        <div className="absolute inset-x-6 top-48 h-px bg-zinc-800/40" />
        <div className="absolute inset-x-6 top-72 h-px bg-zinc-800/40" />
        <div className="absolute inset-x-6 bottom-16 h-px bg-zinc-800/50" />
        <div className="absolute left-6 right-6 top-24 h-36 rounded-full bg-blue-500/5 blur-3xl" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-700 border-t-blue-400" />
        </div>
      </div>
    </div>
  );
}

function DisclosureItem({ label, value, suppressHydration }: { label: string; value: string; suppressHydration?: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-800/50 bg-zinc-900/35 px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-600">
        {label}
      </div>
      <div className="mt-1 text-xs font-medium text-zinc-300" suppressHydrationWarning={suppressHydration}>{value}</div>
    </div>
  );
}

function getQuoteDisclosure(quote: QuoteData) {
  const source = quote.quoteSourceName || "Yahoo Finance";
  const delayMinutes = quote.exchangeDataDelayedBy;
  const delay =
    delayMinutes != null
      ? delayMinutes === 0
        ? "Real-time"
        : `${delayMinutes} min delay`
      : "Delay varies";

  return {
    source,
    time: formatDateTime(quote.regularMarketTime),
    delay,
  };
}

function formatConsensusLabel(value: string) {
  return value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function getResearchCards(
  assetClass: string,
  displayName: string,
  symbol: string
) {
  return [
    {
      title: `Read the ${symbol} trend first`,
      body: `Use the range controls to compare short-term moves with the longer-term ${displayName} ${assetClass.toLowerCase()} chart. A move that looks large on 1D can look routine on a 1Y or 5Y chart.`,
    },
    {
      title: "Check price with volume",
      body:
        "Volume helps show whether a move happened with broad participation or thin trading. Compare recent bars with the average volume and news context before drawing conclusions.",
    },
    {
      title: "Verify before acting",
      body:
        "This page is built for research and education. Quotes, analyst fields, and news can be delayed or revised, so verify important prices with your broker or primary data provider.",
    },
  ];
}

function getDataDefinitions({
  assetClass,
  isCrypto,
  isEquityLike,
  isFuture,
}: {
  assetClass: string;
  isCrypto: boolean;
  isEquityLike: boolean;
  isFuture: boolean;
}) {
  const common = [
    {
      term: "Previous close",
      definition:
        "The most recent prior regular-session close reported by the market data source.",
    },
    {
      term: "Day range",
      definition:
        "The source-reported high and low for the current or most recent trading session.",
    },
    {
      term: "Volume",
      definition:
        "The number of shares, units, contracts, or asset quantity reported as traded during the period.",
    },
    {
      term: "Moving averages",
      definition:
        "The 50-day and 200-day averages smooth recent prices to give quick trend context.",
    },
  ];

  if (isCrypto) {
    return [
      ...common,
      {
        term: "Circulating supply",
        definition:
          "The estimated number of coins or tokens currently circulating in the market.",
      },
      {
        term: "24h volume",
        definition:
          "The source-reported trading activity across supported venues over roughly the last 24 hours.",
      },
    ];
  }

  if (isEquityLike) {
    return [
      ...common,
      {
        term: "Market cap",
        definition:
          "A company or fund size estimate based on price and shares outstanding when source data is available.",
      },
      {
        term: "P/E ratio",
        definition:
          "Price divided by earnings per share. It is most useful when compared with peers and growth expectations.",
      },
    ];
  }

  if (isFuture) {
    return [
      ...common,
      {
        term: `${assetClass} contract`,
        definition:
          "A market instrument whose quoted price can reflect contract specifications, roll timing, and source conventions.",
      },
      {
        term: "Source delay",
        definition:
          "Futures and commodities data can have exchange-specific delays or availability limits.",
      },
    ];
  }

  return common;
}

const learnLinks = [
  {
    href: "/learn/how-to-read-candlestick-charts",
    title: "How to read candlesticks",
    description: "Understand open, high, low, close, bodies, and wicks.",
  },
  {
    href: "/learn/stock-chart-timeframes-explained",
    title: "Chart timeframes explained",
    description: "Know when to use 1D, 1M, 1Y, and 5Y views.",
  },
  {
    href: "/learn/volume-on-stock-charts",
    title: "Volume on stock charts",
    description: "Use trading activity to add context to price moves.",
  },
];

const assetTypeBadgeConfig: Record<string, { label: string; color: string }> = {
  CRYPTOCURRENCY: { label: "Crypto", color: "text-amber-400 bg-amber-400/10 border-amber-400/20" },
  FUTURE: { label: "Futures", color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" },
  COMMODITY: { label: "Commodity", color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" },
};

function AssetTypeBadge({ type }: { type: string }) {
  const cfg = assetTypeBadgeConfig[type];
  if (!cfg) return null;
  return (
    <span className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border ${cfg.color}`}>
      {cfg.label}
    </span>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-7 bg-zinc-800/50 rounded w-20" />
        <div className="h-5 bg-zinc-800/50 rounded w-40" />
      </div>
      <div className="flex items-baseline gap-3 mb-8">
        <div className="h-10 bg-zinc-800/50 rounded w-44" />
        <div className="h-7 bg-zinc-800/50 rounded w-32" />
      </div>
      <div className="h-[480px] bg-zinc-800/30 rounded-2xl mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="h-[520px] bg-zinc-800/30 rounded-2xl" />
        <div className="lg:col-span-2 space-y-6">
          <div className="h-56 bg-zinc-800/30 rounded-2xl" />
          <div className="h-56 bg-zinc-800/30 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
