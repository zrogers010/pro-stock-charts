"use client";

import type { DemoChainSnapshot } from "@/lib/options/chain";
import { compareDemoExpirations } from "@/lib/options/demo-compare";
import { demoChainPath } from "@/lib/options/demo-routes";
import { parseUsd } from "@/lib/options/money";
import { formatUsd } from "@/lib/options/presentation";
import { useState } from "react";
import { Breakevens } from "./ExpirationScenarios";

const examplePairs = {
  put: ["demo-jan18-put-20", "demo-jan25-put-20"],
  call: ["demo-jan18-call-22", "demo-jan25-call-22"],
} as const;

const inputClass = "block w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";
const cell = "px-3 py-2 align-top";

export default function DemoExpirationComparison({ snapshot, initialRight, initialPrice }: {
  snapshot: DemoChainSnapshot; initialRight: "put" | "call"; initialPrice?: string;
}) {
  const [right, setRight] = useState(initialRight);
  const [price, setPrice] = useState(initialPrice ?? snapshot.underlying.price ?? "");
  const result = compareDemoExpirations(snapshot, examplePairs[right], price);
  const invalidPrice = !result.ok && result.reason === "invalid-price";

  return (
    <section aria-labelledby="demo-expiration-comparison" className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-6">
      <h2 id="demo-expiration-comparison" className="text-xl font-semibold text-white">Compare two demo expirations</h2>
      <p className="text-sm leading-relaxed text-zinc-300">
        Compare the same strike in two fictional expirations. Both model one contract at its illustrative bid with no fees.
        For covered calls, each alternative includes 100 fictional shares valued at the synthetic underlying price.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-medium text-zinc-200">
          <span>Comparison strategy</span>
          <select className={inputClass} value={right} onChange={(event) => setRight(event.target.value === "call" ? "call" : "put")}>
            <option value="put">Cash-secured puts</option>
            <option value="call">Covered calls</option>
          </select>
        </label>
        <label className="space-y-1.5 text-sm font-medium text-zinc-200">
          <span>Comparison stock price ($)</span>
          <input className={inputClass} value={price} onChange={(event) => setPrice(event.target.value)}
            inputMode="decimal" maxLength={14} aria-invalid={invalidPrice} aria-describedby="demo-comparison-price-context" />
        </label>
      </div>
      <p id="demo-comparison-price-context" className="text-sm leading-relaxed text-zinc-400">
        Apply the same stock price at each contract’s own expiration. These are separate alternatives, not a combined
        position or a roll. The comparison does not account for time value, early assignment, or liquidity.
      </p>
      {!result.ok ? (
        <p role="status" className="text-sm text-amber-200">
          {invalidPrice ? "Enter a nonnegative USD price with up to four decimal places." :
            "This snapshot does not contain two eligible expirations for this example."}
        </p>
      ) : (
        <div tabIndex={0} role="region" aria-label="Scrollable demo expiration comparison"
          className="overflow-x-auto rounded-lg border border-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">
          <table className="w-full text-left text-sm tabular-nums">
            <caption className="sr-only">Fictional alternatives at the same stock price on their respective expiration dates.</caption>
            <thead className="bg-zinc-950 text-zinc-300">
              <tr>
                <th scope="col" className={cell}>Metric</th>
                {result.outcomes.map(({ contract }) => (
                  <th scope="col" key={contract.id} className={`${cell} whitespace-nowrap`}>
                    <time dateTime={contract.expiry}>{contract.expiry}</time>
                    <span className="block font-normal">{formatUsd(parseUsd(contract.strike)!)} {contract.right}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 text-zinc-200">
              <tr>
                <th scope="row" className={cell}>Illustrative bid per share</th>
                {result.outcomes.map(({ contract, bid }) => <td key={contract.id} className={cell}>{formatUsd(parseUsd(bid)!)}</td>)}
              </tr>
              <tr>
                <th scope="row" className={cell}>Gross illustrative premium</th>
                {result.outcomes.map(({ contract, data }) => <td key={contract.id} className={cell}>{formatUsd(data.grossPremium)}</td>)}
              </tr>
              <tr>
                <th scope="row" className={cell}>{right === "put" ? "Gross strike collateral" : "Shares set aside"}</th>
                {result.outcomes.map((outcome) => <td key={outcome.contract.id} className={cell}>
                  {outcome.right === "put" ? formatUsd(outcome.data.grossCollateral) : outcome.data.coveredShares}
                </td>)}
              </tr>
              <tr>
                <th scope="row" className={cell}>Breakeven stock price</th>
                {result.outcomes.map(({ contract, data }) => <td key={contract.id} className={cell}><Breakevens values={data.breakevens} /></td>)}
              </tr>
              <tr>
                <th scope="row" className={cell}>Expiration P/L at this price</th>
                {result.outcomes.map(({ contract, scenario }) => <td key={contract.id} className={cell}>{formatUsd(scenario.profitLoss, true)}</td>)}
              </tr>
              <tr>
                <th scope="row" className={cell}>Modeled assignment</th>
                {result.outcomes.map(({ contract, scenario }) => <td key={contract.id} className={cell}>{scenario.modeledAssignment ? "Yes" : "No"}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {result.ok && <p className="text-sm text-zinc-400">
        <a className="text-blue-300 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
          href={`${demoChainPath}?${new URLSearchParams({ comparison: right, price })}#demo-expiration-comparison`}>
          Open shareable comparison
        </a>{" "}and copy the page address. The link includes the strategy and hypothetical stock price.
      </p>}
    </section>
  );
}
