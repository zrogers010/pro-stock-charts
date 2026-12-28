import { demoQuoteLabels } from "@/components/options/DemoQuoteLabels";
import { Breakevens } from "@/components/options/ExpirationScenarios";
import { MethodologyLink, OptionsShell } from "@/components/options/OptionsPages";
import { demoCalculatorPath, demoChainPath, demoRobots, demoScreenerPath } from "@/lib/options/demo-routes";
import { demoScreenQuery, readDemoScreen, screenDemoChain } from "@/lib/options/demo-screen";
import { optionsMetadata } from "@/lib/options/pages";
import { parseUsd } from "@/lib/options/money";
import { formatRatio, formatUsd } from "@/lib/options/presentation";
import { getDemoOptionsChain, isOptionsChainDemoEnabled } from "@/lib/providers/options-demo-provider";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

const title = "Synthetic Options Screener";
const description = "Filter fictional cash-secured puts or covered calls and compare their downside at expiration.";
const control = "block w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";
const link = "text-blue-300 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";
const cell = "px-3 py-2 align-top whitespace-nowrap";
const count = new Intl.NumberFormat("en-US");

export const dynamic = "force-dynamic";
export const metadata: Metadata = { ...optionsMetadata(demoScreenerPath, title, description), robots: demoRobots };

export default async function DemoScreenerPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!isOptionsChainDemoEnabled()) notFound();
  const snapshot = getDemoOptionsChain();
  const filters = snapshot && readDemoScreen(snapshot, await searchParams);
  const result = snapshot && filters && screenDemoChain(snapshot, filters);
  const pageHref = (page: number) => filters ? `${demoScreenerPath}?${demoScreenQuery(filters, page)}#screen-results` : demoScreenerPath;

  return (
    <OptionsShell title={title} description={description} back={{ href: demoChainPath, label: "Back to the synthetic chain" }}>
      <p className="mb-6 rounded-xl border border-amber-900/70 bg-amber-950/30 p-4 text-sm leading-relaxed text-amber-200">
        <strong>Demo only — not market data.</strong> The symbol, prices, timestamps and contract terms are fictional.
        There are no live or delayed quotes and the screener does not rank trades.
      </p>
      {snapshot && filters && result ? (
        <div className="space-y-6">
          <section aria-labelledby="screen-filters" className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-6">
            <h2 id="screen-filters" className="text-xl font-semibold text-white">Filters</h2>
            <p className="text-sm text-zinc-300">
              {snapshot.underlying.symbol} · Synthetic snapshot <time dateTime={snapshot.asOf}>{snapshot.asOf.replace("T", " ").replace("Z", " UTC")}</time>.
              Leave an optional filter blank to allow unknown observations. Copy the page address after applying filters to share this view.
            </p>
            <form action={`${demoScreenerPath}#screen-results`} method="get" className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <label className="space-y-1.5 text-sm font-medium text-zinc-200">
                  <span>Strategy</span>
                  <select name="right" className={control} defaultValue={filters.right} aria-invalid={Boolean(filters.errors.right)}
                    aria-describedby={filters.errors.right ? "screen-error-right" : undefined}>
                    <option value="put">Cash-secured puts</option>
                    <option value="call">Covered calls</option>
                  </select>
                  {filters.errors.right && <span id="screen-error-right" className="block text-amber-200">{filters.errors.right}</span>}
                </label>
                <label className="space-y-1.5 text-sm font-medium text-zinc-200">
                  <span>Expiration</span>
                  <select name="expiry" className={control} defaultValue={filters.expiry} aria-invalid={Boolean(filters.errors.expiry)}
                    aria-describedby={filters.errors.expiry ? "screen-error-expiry" : undefined}>
                    <option value="">All expirations</option>
                    {filters.expiries.map((expiry) => <option key={expiry}>{expiry}</option>)}
                  </select>
                  {filters.errors.expiry && <span id="screen-error-expiry" className="block text-amber-200">{filters.errors.expiry}</span>}
                </label>
                {([
                  ["minVolume", "Minimum volume"],
                  ["minInterest", "Minimum open interest"],
                  ["maxSpread", "Maximum spread (%)"],
                ] as const).map(([field, label]) => (
                  <label key={field} className="space-y-1.5 text-sm font-medium text-zinc-200">
                    <span>{label}</span>
                    <input name={field} className={control} inputMode="numeric" maxLength={field === "maxSpread" ? 2 : 9}
                      placeholder={field === "maxSpread" ? "Up to 25" : "Optional"} defaultValue={filters[field] ?? ""}
                      aria-invalid={Boolean(filters.errors[field])} aria-describedby={filters.errors[field] ? `screen-error-${field}` : undefined} />
                    {filters.errors[field] && <span id={`screen-error-${field}`} className="block text-amber-200">{filters.errors[field]}</span>}
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <button className="rounded-lg bg-blue-400 px-4 py-2 font-semibold text-zinc-950 hover:bg-blue-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">Apply filters</button>
                <Link className={link} href={demoScreenerPath}>Reset filters</Link>
              </div>
            </form>
          </section>

          <section aria-labelledby="screen-results" className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-6">
            <h2 id="screen-results" tabIndex={-1} className="text-xl font-semibold text-white">Screen results</h2>
            {Object.keys(filters.errors).length ? <p role="status" className="text-sm text-amber-200">Correct the filters above to see results.</p> : <>
              <p role="status" className="text-sm text-zinc-300">
                Matched {result.matched} of {result.counts.considered} synthetic contracts in the selected strategy and expiration scope.
                {result.rows.length === 0 && " Loosen your filters to look for more contracts."}
              </p>
              <p className="text-sm leading-relaxed text-zinc-400">
                {result.counts.quoteBlocked} blocked by quote quality or contract terms · {result.counts.liquidityUnknown} missing required liquidity data ·{" "}
                {result.counts.outsideFilters} outside liquidity filters · {result.counts.payoffUnavailable} with unavailable payoff.
                {" "}{snapshot.rejectedRows} malformed or ambiguous rows were excluded from the entire snapshot.
              </p>
              {Object.entries(result.flags).length > 0 && <p className="text-sm leading-relaxed text-zinc-400">
                Quote flags (a contract can have more than one): {Object.entries(demoQuoteLabels).flatMap(([flag, label]) => {
                  const total = result.flags[flag as keyof typeof result.flags];
                  return total ? [`${label}: ${total}`] : [];
                }).join(" · ")}.
              </p>}
              <p className="text-sm leading-relaxed text-zinc-400">
                Event coverage: unknown; this fixture has no earnings or dividend calendar.
                {result.rows.length > 0 && result.stressPrice !== null && <>
                  {" "}Stress P/L assumes a stock price of {formatUsd(result.stressPrice)} at each contract’s own expiration
                  (20% below the synthetic reference, truncated to four decimal places). Each row models one contract at
                  its illustrative bid with no fees. Covered calls include 100 fictional shares valued at the synthetic reference.
                </>}
              </p>
              {result.rows.length > 0 && <div tabIndex={0} role="region" aria-label="Scrollable synthetic screener results"
                className="overflow-x-auto rounded-lg border border-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
                <table className="w-full text-left text-sm tabular-nums">
                  <caption className="sr-only">Fictional candidates in expiration and strike order, not ranked.</caption>
                  <thead className="bg-zinc-950 text-zinc-300">
                    <tr>{["Contract", "Spread", "Volume", "Open interest", "Gross credit", filters.right === "put" ? "Gross collateral" : "Shares set aside",
                      "Breakeven", "Stress P/L"].map((heading) => <th key={heading} scope="col" className={cell}>{heading}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800 text-zinc-200">
                    {result.rows.map(({ contract, right, data, spread, stressProfitLoss }) => (
                      <tr key={contract.id}>
                        <th scope="row" className={cell}>
                          <Link className={link} href={demoCalculatorPath(snapshot.snapshotId, contract.id)}>
                            {formatUsd(parseUsd(contract.strike)!)} {right} · <time dateTime={contract.expiry}>{contract.expiry}</time>
                          </Link>
                        </th>
                        <td className={cell}>{formatRatio(spread)}</td>
                        <td className={cell}>{contract.quote.volume === null ? "Unknown" : count.format(contract.quote.volume)}</td>
                        <td className={cell}>{contract.quote.openInterest ? <>
                          {count.format(contract.quote.openInterest.count)}
                          <time className="block text-xs text-zinc-400" dateTime={contract.quote.openInterest.asOfDate}>{contract.quote.openInterest.asOfDate}</time>
                        </> : "Unknown"}</td>
                        <td className={cell}>{formatUsd(data.grossPremium)}</td>
                        <td className={cell}>{right === "put" ? formatUsd(data.grossCollateral) : count.format(data.coveredShares)}</td>
                        <td className={cell}><Breakevens values={data.breakevens} /></td>
                        <td className={cell}>{formatUsd(stressProfitLoss, true)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>}
              {result.pages > 1 && <nav aria-label="Screener result pages" className="flex flex-wrap gap-4 text-sm">
                {result.page > 1 && <Link className={link} href={pageHref(result.page - 1)}>Previous page</Link>}
                <span>Page {result.page} of {result.pages}</span>
                {result.page < result.pages && <Link className={link} href={pageHref(result.page + 1)}>Next page</Link>}
              </nav>}
            </>}
            <div className="flex flex-wrap gap-4 text-sm">
              <Link className={link} href={`${demoChainPath}?comparison=${filters.right}#demo-expiration-comparison`}>Compare two demo expirations</Link>
              <MethodologyLink />
            </div>
          </section>
        </div>
      ) : <p role="status" className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-sm text-zinc-300">The synthetic fixture is unavailable. No substitute quotes are shown.</p>}
    </OptionsShell>
  );
}
