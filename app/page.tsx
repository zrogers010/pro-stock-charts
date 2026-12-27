import Header from "@/components/Header";
import SavedMarkets from "@/components/SavedMarkets";
import SearchBox from "@/components/SearchBox";
import { educationArticles } from "@/lib/education";
import { indicatorArticles } from "@/lib/indicators";
import { marketHubs, siteUrl } from "@/lib/markets";
import Link from "next/link";

export const revalidate = 300;

const popularStocks = [
  { symbol: "AAPL", name: "Apple Inc." },
  { symbol: "MSFT", name: "Microsoft Corp." },
  { symbol: "GOOGL", name: "Alphabet Inc." },
  { symbol: "AMZN", name: "Amazon.com Inc." },
  { symbol: "TSLA", name: "Tesla Inc." },
  { symbol: "NVDA", name: "NVIDIA Corp." },
  { symbol: "META", name: "Meta Platforms" },
  { symbol: "JPM", name: "JPMorgan Chase" },
];

const popularCrypto = [
  { symbol: "BTC-USD", name: "Bitcoin" },
  { symbol: "ETH-USD", name: "Ethereum" },
  { symbol: "SOL-USD", name: "Solana" },
  { symbol: "XRP-USD", name: "XRP" },
];

const popularCommodities = [
  { symbol: "GC=F", name: "Gold" },
  { symbol: "SI=F", name: "Silver" },
  { symbol: "CL=F", name: "Crude Oil" },
  { symbol: "NG=F", name: "Natural Gas" },
];

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ProStockCharts",
    url: siteUrl,
    description:
      "Free professional stock charts, market data, news, and exportable historical price data.",
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/stock/{search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <div className="min-h-screen">
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main>
        {/* Hero */}
        <div className="flex flex-col items-center justify-center px-4 pt-28 pb-20">
          <div className="w-14 h-14 bg-blue-500 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-blue-500/20">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
              <polyline points="16 7 22 7 22 13" />
            </svg>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-white text-center mb-3 tracking-tight">
            Free Professional Stock Charts
          </h1>
          <p className="text-zinc-400 text-lg text-center mb-10 max-w-2xl">
            Fast interactive stock charts, candlestick views, market data, news,
            and CSV exports for stocks, ETFs, crypto, commodities, futures, and
            indices. No signup required.
          </p>
          <div className="w-full max-w-xl">
            <SearchBox autoFocus large />
          </div>

          {/* Intent Chips */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 max-w-2xl">
            <span className="text-xs text-zinc-500 mr-1">Quick access:</span>
            <Link
              href="/stock/AAPL"
              className="inline-flex items-center rounded-lg bg-zinc-800/60 border border-zinc-700/50 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700/60 hover:border-zinc-600/60 transition-all"
            >
              AAPL
            </Link>
            <Link
              href="/stock/NVDA"
              className="inline-flex items-center rounded-lg bg-zinc-800/60 border border-zinc-700/50 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700/60 hover:border-zinc-600/60 transition-all"
            >
              NVDA
            </Link>
            <Link
              href="/stock/BTC-USD"
              className="inline-flex items-center rounded-lg bg-zinc-800/60 border border-zinc-700/50 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700/60 hover:border-zinc-600/60 transition-all"
            >
              BTC-USD
            </Link>
            <Link
              href="/market-movers"
              className="inline-flex items-center rounded-lg bg-blue-500/10 border border-blue-500/30 px-3 py-1.5 text-sm font-medium text-blue-400 hover:bg-blue-500/20 hover:border-blue-500/40 transition-all"
            >
              Market movers
            </Link>
            <Link
              href="/compare"
              className="inline-flex items-center rounded-lg bg-blue-500/10 border border-blue-500/30 px-3 py-1.5 text-sm font-medium text-blue-400 hover:bg-blue-500/20 hover:border-blue-500/40 transition-all"
            >
              Compare
            </Link>
          </div>
        </div>

        {/* Popular Assets */}
        <div className="max-w-4xl mx-auto px-4 pb-24 space-y-8">
          <div>
            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
              Popular Stocks
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {popularStocks.map((stock) => (
                <Link
                  key={stock.symbol}
                  href={`/stock/${stock.symbol}`}
                  className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl px-4 py-3.5 hover:bg-zinc-800/60 hover:border-zinc-700/60 transition-all group"
                >
                  <div className="font-semibold text-white group-hover:text-blue-400 transition-colors text-sm">
                    {stock.symbol}
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5 truncate">
                    {stock.name}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
              Crypto
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {popularCrypto.map((item) => (
                <Link
                  key={item.symbol}
                  href={`/stock/${item.symbol}`}
                  className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl px-4 py-3.5 hover:bg-zinc-800/60 hover:border-zinc-700/60 transition-all group"
                >
                  <div className="font-semibold text-white group-hover:text-amber-400 transition-colors text-sm">
                    {item.symbol}
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5 truncate">
                    {item.name}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
              Commodities & Futures
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {popularCommodities.map((item) => (
                <Link
                  key={item.symbol}
                  href={`/stock/${item.symbol}`}
                  className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl px-4 py-3.5 hover:bg-zinc-800/60 hover:border-zinc-700/60 transition-all group"
                >
                  <div className="font-semibold text-white group-hover:text-emerald-400 transition-colors text-sm">
                    {item.symbol}
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5 truncate">
                    {item.name}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <SavedMarkets />

        <section className="max-w-4xl mx-auto px-4 pb-24">
          <div className="bg-zinc-900/40 border border-zinc-800/40 rounded-3xl p-6 sm:p-8">
            <h2 className="text-2xl font-semibold text-white tracking-tight mb-3">
              Professional charting without the clutter
            </h2>
            <p className="text-zinc-400 leading-relaxed mb-6">
              ProStockCharts is built for quick market research: type a ticker,
              open a clean chart, switch between line and candlestick views, and
              export historical price data when you need it. Use it to scan
              popular stocks, broad market ETFs, crypto pairs, commodity
              futures, and major indices from one fast interface.
            </p>
            <div className="grid sm:grid-cols-3 gap-3">
              {[
                "No account or paywall",
                "Line and candlestick charts",
                "CSV and JSON data exports",
              ].map((item) => (
                <div
                  key={item}
                  className="bg-zinc-800/30 rounded-xl px-4 py-3 text-sm text-zinc-300"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 pb-24">
          <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
            Explore Markets
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {marketHubs.map((hub) => (
              <Link
                key={hub.slug}
                href={`/${hub.slug}`}
                className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5 hover:bg-zinc-800/50 hover:border-zinc-700/60 transition-all"
              >
                <div className="text-sm font-semibold text-white mb-2">
                  {hub.title}
                </div>
                <p className="text-sm text-zinc-500 line-clamp-4">
                  {hub.description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 pb-24">
          <div className="grid gap-4 md:grid-cols-2">
            <Link
              href="/market-movers"
              className="block bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5 hover:bg-zinc-800/50 hover:border-zinc-700/60 transition-all"
            >
              <div className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">
                Daily Market Scan
              </div>
              <h2 className="text-xl font-semibold text-white tracking-tight mb-2">
                Stock Market Movers
              </h2>
              <p className="text-sm text-zinc-500 leading-relaxed">
                Review today&apos;s top gainers, top losers, and most active US
                stocks, then open full chart pages for deeper research.
              </p>
            </Link>
            <Link
              href="/compare"
              className="block bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5 hover:bg-zinc-800/50 hover:border-zinc-700/60 transition-all"
            >
              <div className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">
                Compare
              </div>
              <h2 className="text-xl font-semibold text-white tracking-tight mb-2">
                ETF and Stock Comparisons
              </h2>
              <p className="text-sm text-zinc-500 leading-relaxed">
                Compare curated pairs like SPY vs QQQ and AAPL vs MSFT with
                quote snapshots and direct chart links.
              </p>
            </Link>
            <Link
              href="/tools/position-size-calculator"
              className="block bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5 hover:bg-zinc-800/50 hover:border-zinc-700/60 transition-all"
            >
              <div className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">
                Tools
              </div>
              <h2 className="text-xl font-semibold text-white tracking-tight mb-2">
                Position Size Calculator
              </h2>
              <p className="text-sm text-zinc-500 leading-relaxed">
                Estimate shares, units, and capital at risk from account size,
                risk percentage, entry price, and stop price.
              </p>
            </Link>
            <Link
              href="/options"
              className="block rounded-2xl border border-zinc-800/50 bg-zinc-900/50 p-5 transition-colors hover:border-zinc-600"
            >
              <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-blue-400">
                Manual calculators
              </div>
              <h2 className="mb-2 text-xl font-semibold text-white">Options Intelligence</h2>
              <p className="text-sm leading-relaxed text-zinc-400">
                Model collateral and expiration outcomes for cash-secured puts and covered calls.
              </p>
            </Link>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 pb-24">
          <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
            Learn Stock Charts
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {educationArticles.slice(0, 4).map((article) => (
              <Link
                key={article.slug}
                href={`/learn/${article.slug}`}
                className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5 hover:bg-zinc-800/50 hover:border-zinc-700/60 transition-all"
              >
                <div className="text-sm font-semibold text-white mb-2">
                  {article.title}
                </div>
                <p className="text-sm text-zinc-500 line-clamp-2">
                  {article.description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 pb-24">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-2">
                Technical Indicators
              </h2>
              <p className="text-sm text-zinc-400">
                SMA, EMA, Bollinger Bands, RSI, and MACD are now available on every chart.
                Toggle them in the chart settings.
              </p>
            </div>
            <Link
              href="/indicators"
              className="text-sm font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
            >
              View all
            </Link>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {indicatorArticles.map((article) => (
              <Link
                key={article.slug}
                href={`/indicators/${article.slug}`}
                className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5 hover:bg-zinc-800/50 hover:border-zinc-700/60 transition-all"
              >
                <div className="text-sm font-semibold text-white mb-2">
                  {article.shortTitle}
                </div>
                <p className="text-sm text-zinc-500 line-clamp-3">
                  {article.description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Premium Section - Demoted below the fold */}
        <section className="max-w-4xl mx-auto px-4 pb-24">
          <div className="bg-zinc-900/40 border border-zinc-800/40 rounded-3xl p-6 sm:p-8">
            <div className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">
              Coming Later
            </div>
            <h2 className="text-2xl font-semibold text-white tracking-tight mb-3">
              Premium workflow sync, only if it is useful
            </h2>
            <p className="text-zinc-400 leading-relaxed mb-5">
              Core charts stay free. If you want synced watchlists, saved chart
              layouts, alerts, or multi-chart dashboards later, you can mark
              which workflows matter without creating an account.
            </p>
            <Link
              href="/premium"
              className="inline-flex items-center justify-center rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-100 transition-colors hover:bg-zinc-700"
            >
              Explore premium ideas
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
