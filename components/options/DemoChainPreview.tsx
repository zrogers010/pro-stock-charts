"use client";

import { assessDemoQuote, type DemoChainSnapshot } from "@/lib/options/chain";
import { analyzeDemoContract } from "@/lib/options/demo-payoff";
import { demoCalculatorPath, demoScreenerPath } from "@/lib/options/demo-routes";
import { parseUsd } from "@/lib/options/money";
import { formatRatio, formatUsd } from "@/lib/options/presentation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import DemoExpirationComparison from "./DemoExpirationComparison";
import { demoQuoteLabels as flags } from "./DemoQuoteLabels";
import ExpirationScenarios, { Breakevens, OptionMetrics } from "./ExpirationScenarios";

const selectClass = "block w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";
const textLink = "text-blue-300 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";
const counts = new Intl.NumberFormat("en-US");

function price(value: string | null) {
  const parsed = value === null ? null : parseUsd(value);
  return parsed === null ? "—" : formatUsd(parsed);
}

function Timestamp({ value, withDate = false }: { value: string | null; withDate?: boolean }) {
  if (!value) return "—";
  return <time dateTime={value} title={value}>{withDate && `${value.slice(0, 10)} `}{value.slice(11, 19)} UTC</time>;
}

export default function DemoChainPreview({ snapshot, initialContractId, comparisonRight, comparisonPrice }: {
  snapshot: DemoChainSnapshot; initialContractId?: string; comparisonRight: "put" | "call"; comparisonPrice?: string;
}) {
  const expiries = Array.from(new Set(snapshot.contracts.map(({ expiry }) => expiry)));
  const [expiry, setExpiry] = useState(() => snapshot.contracts.find(({ id }) => id === initialContractId)?.expiry ?? expiries[0] ?? "");
  const [side, setSide] = useState("all");
  const [qualityFilter, setQualityFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(initialContractId ?? "");
  const detailHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (selectedId) detailHeading.current?.focus();
  }, [selectedId]);
  const visible = snapshot.contracts
    .filter((contract) => contract.expiry === expiry && (side === "all" || contract.right === side))
    .map((contract) => ({ contract, quality: assessDemoQuote(snapshot, contract) }))
    .filter(({ quality }) => qualityFilter === "all" || (qualityFilter === "eligible" ? quality.flags.length === 0 : quality.flags.length > 0));
  const selected = visible.find(({ contract }) => contract.id === selectedId)
    ?? visible.find(({ quality }) => quality.illustrativeBid !== null)
    ?? visible[0];
  const analysis = selected ? analyzeDemoContract(snapshot, selected.contract.id) : null;

  return (
    <div className="space-y-6">
      <section aria-labelledby="demo-underlying" className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-6">
        <h2 id="demo-underlying" className="text-xl font-semibold text-white">{snapshot.underlying.symbol} · Fictional {snapshot.underlying.kind}</h2>
        <OptionMetrics metrics={[
          ["Synthetic underlying price", price(snapshot.underlying.price)],
          ["Underlying observed at (simulated)", <Timestamp value={snapshot.underlying.observedAt} withDate />],
          ["Synthetic snapshot time", <Timestamp value={snapshot.asOf} withDate />],
          ["Synthetic session date", snapshot.sessionDate],
        ]} />
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link className={textLink} href={demoScreenerPath}>Open the synthetic screener</Link>
          <a className={textLink} href="#demo-expiration-comparison">Jump to expiration comparison</a>
        </div>
      </section>

      <section aria-labelledby="demo-chain-table" className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-6">
        <h2 id="demo-chain-table" className="text-xl font-semibold text-white">Synthetic option chain</h2>
        <p className="text-sm leading-relaxed text-zinc-400">
          Quote quality is measured at the fixed demo snapshot. Payoff requires standard contract terms,
          a positive bid, a valid ask, a spread no wider than 25% of midpoint, prices no more than 60 seconds
          old, and option and underlying timestamps within 30 seconds of each other.
        </p>
        {expiries.length > 0 && <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1.5 text-sm font-medium text-zinc-200">
            <span>Expiration</span>
            <select className={selectClass} value={expiry} onChange={(event) => { setExpiry(event.target.value); setSelectedId(""); }}>
              {expiries.map((day) => <option key={day} value={day}>{day}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium text-zinc-200">
            <span>Contract type</span>
            <select className={selectClass} value={side} onChange={(event) => { setSide(event.target.value); setSelectedId(""); }}>
              <option value="all">Puts and calls</option><option value="put">Puts</option><option value="call">Calls</option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium text-zinc-200">
            <span>Quote quality</span>
            <select className={selectClass} value={qualityFilter} onChange={(event) => { setQualityFilter(event.target.value); setSelectedId(""); }}>
              <option value="all">All rows</option><option value="eligible">Can model payoff</option><option value="review">Needs review</option>
            </select>
          </label>
        </div>}
        <p role="status" className="text-sm text-zinc-400">
          {visible.length ? `Showing ${visible.length} synthetic ${visible.length === 1 ? "contract" : "contracts"}.` :
            expiries.length ? "No contracts match these filters. Change a filter to see more rows." : "This snapshot has no displayable contracts."}
          {snapshot.rejectedRows > 0 && ` ${snapshot.rejectedRows} malformed or ambiguous rows were excluded during normalization.`}
        </p>
        {visible.length > 0 && <div tabIndex={0} role="region" aria-label="Scrollable synthetic option chain"
          className="overflow-x-auto rounded-lg border border-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
          <table className="w-full text-left text-xs tabular-nums sm:text-sm">
            <caption className="sr-only">Fictional contracts ordered by strike. Prices in USD per share.</caption>
            <thead className="bg-zinc-950 text-xs text-zinc-300">
              <tr>
                <th scope="col" className="p-3">Contract</th>
                <th scope="col" className="p-3">Bid</th>
                <th scope="col" className="p-3">Ask</th>
                <th scope="col" className="p-3">Spread</th>
                <th scope="col" className="p-3">Option time</th>
                <th scope="col" className="p-3">Volume</th>
                <th scope="col" className="p-3">Open interest</th>
                <th scope="col" className="p-3">Quote quality</th>
              </tr>
            </thead>
            <tbody className="text-zinc-200">
              {visible.map(({ contract, quality }) => <tr key={contract.id} className="border-t border-zinc-800">
                <th scope="row" className="p-3">
                  <button type="button" className={`whitespace-nowrap ${textLink}`} aria-controls="demo-contract-detail"
                    aria-label={`Inspect ${contract.right} at ${price(contract.strike)}${quality.flags.includes("unsupported-terms") ? ", unsupported terms" : ""}`}
                    aria-pressed={selected?.contract.id === contract.id}
                    onClick={() => {
                      if (selectedId === contract.id) detailHeading.current?.focus();
                      else setSelectedId(contract.id);
                    }}>
                    {price(contract.strike)} {contract.right}
                  </button>
                </th>
                <td className="whitespace-nowrap p-3">{price(contract.quote.bid)}</td>
                <td className="whitespace-nowrap p-3">{price(contract.quote.ask)}</td>
                <td className="whitespace-nowrap p-3">
                  {quality.spread === null ? "—" : formatUsd(quality.spread)}
                  {quality.spreadRatio && <span className="block text-xs text-zinc-400">{formatRatio(quality.spreadRatio)}</span>}
                </td>
                <td className="whitespace-nowrap p-3"><Timestamp value={contract.quote.observedAt} /></td>
                <td className="p-3">{contract.quote.volume === null ? "—" : counts.format(contract.quote.volume)}</td>
                <td className="whitespace-nowrap p-3">{contract.quote.openInterest ? <>
                  {counts.format(contract.quote.openInterest.count)}
                  <time className="block text-xs text-zinc-400" dateTime={contract.quote.openInterest.asOfDate}>{contract.quote.openInterest.asOfDate}</time>
                </> : "—"}</td>
                <td className={`min-w-36 p-3 ${quality.flags.length ? "text-amber-200" : "text-blue-200"}`}>
                  {quality.flags.length ? quality.flags.map((flag) => flags[flag]).join("; ") : "Can model payoff"}
                </td>
              </tr>)}
            </tbody>
          </table>
        </div>}
      </section>

      {selected && <section id="demo-contract-detail" aria-labelledby="demo-contract-heading" className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-6">
        <h2 id="demo-contract-heading" tabIndex={-1} ref={detailHeading} className="text-xl font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">
          Demo contract: {price(selected.contract.strike)} {selected.contract.right} · {selected.contract.expiry}
        </h2>
        <p className="break-words text-sm text-zinc-400">{selected.contract.id} · Snapshot {snapshot.snapshotId} · <Timestamp value={snapshot.asOf} withDate /></p>
        {analysis ? <>
          <p className="text-sm leading-relaxed text-zinc-300">
            Expiration payoff for one synthetic contract using an illustrative bid of {price(analysis.bid)} and no fees.
            {analysis.right === "call" && " The example assumes 100 eligible shares valued at the synthetic underlying price."}
            {" "}This is not a market quote or an executable price.
          </p>
          <Link className={`${textLink} inline-block text-sm`}
            href={demoCalculatorPath(snapshot.snapshotId, selected.contract.id)}>
            Open in editable demo calculator
          </Link>
          <OptionMetrics metrics={[
            ["Gross illustrative premium", formatUsd(analysis.data.grossPremium)],
            analysis.right === "put" ? ["Gross strike collateral", formatUsd(analysis.data.grossCollateral)]
              : ["Shares set aside in the example", counts.format(analysis.data.coveredShares)],
            ["Breakeven stock price", <Breakevens values={analysis.data.breakevens} />],
          ]} />
          <ExpirationScenarios data={analysis.data} stockOnly={analysis.right === "call"} />
        </> : (
          <p className="text-sm leading-relaxed text-amber-200">
            Payoff is unavailable: {selected.quality.flags.map((flag) => flags[flag]).join("; ") || "no usable illustrative bid"}.
          </p>
        )}
        <a className={`${textLink} inline-block text-sm`} href="#demo-chain-table">Back to the chain table</a>
      </section>}
      <DemoExpirationComparison key={`${comparisonRight}:${comparisonPrice ?? ""}`} snapshot={snapshot}
        initialRight={comparisonRight} initialPrice={comparisonPrice} />
    </div>
  );
}
