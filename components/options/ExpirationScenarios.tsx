import type { Breakeven, ExpirationScenario } from "@/lib/options/payoff";
import { formatUsd } from "@/lib/options/presentation";
import type { ReactNode } from "react";
import PayoffChart from "./PayoffChart";

const zero = BigInt(0);

export function OptionMetrics({ metrics }: { metrics: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-2 min-[380px]:grid-cols-2">
      {metrics.map(([label, value]) => (
        <div key={label} className="min-w-0 rounded-lg bg-zinc-950/75 p-3">
          <dt className="text-xs leading-relaxed text-zinc-400">{label}</dt>
          <dd className="mt-1 break-words font-semibold tabular-nums text-zinc-100">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Breakevens({ values }: { values: Breakeven[] }) {
  if (values.length === 0) return "No exact breakeven";
  return values.map((value, i) => <span className="block" key={i}>
    {value.kind === "point"
      ? formatUsd(value.price.numerator, false, value.price.denominator)
      : `${value.includesFrom ? "At or above" : "Above"} ${formatUsd(value.from)}`}
  </span>);
}

export type ExpirationData = {
  profitLossAtZero: bigint;
  strikePayoff: { price: bigint; at: bigint; below: bigint; above: bigint };
  scenarios: (ExpirationScenario & { stockOnlyProfitLoss?: bigint })[];
};

/** Callers supply the visitor’s scenario first; duplicates share the same exact P/L. */
export default function ExpirationScenarios({ data, stockOnly = false }: { data: ExpirationData; stockOnly?: boolean }) {
  const customPrice = data.scenarios[0].price;
  const rows = Array.from(new Map(data.scenarios.map((row) => [row.price, row])).values())
    .sort((a, b) => a.price < b.price ? -1 : a.price > b.price ? 1 : 0);
  return (
    <>
      <PayoffChart strike={data.strikePayoff} atZero={data.profitLossAtZero} lastScenario={rows[rows.length - 1].price} />
      <div tabIndex={0} role="region" aria-label="Scrollable expiration scenarios"
        className="overflow-x-auto rounded-lg border border-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
        <table className="w-full text-left text-xs tabular-nums sm:text-sm">
          <caption className="px-3 py-2 text-left font-semibold text-white">Expiration scenarios</caption>
          <thead className="bg-zinc-950 text-xs text-zinc-300">
            <tr>
              <th scope="col" className="p-2.5">Stock price</th>
              <th scope="col" className="p-2.5">Position P/L</th>
              {stockOnly && <th scope="col" className="p-2.5">Stock-only P/L</th>}
              <th scope="col" className="p-2.5">Modeled assignment</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => <tr key={row.price.toString()} className={`border-t border-zinc-800 ${row.price === customPrice ? "bg-blue-950/40" : ""}`}>
              <th scope="row" className="whitespace-nowrap p-2.5 font-medium text-zinc-100">
                {formatUsd(row.price)}
                {row.price === customPrice && <span className="block text-xs text-blue-200">Your scenario</span>}
              </th>
              <td className={`p-2.5 ${row.profitLoss < zero ? "text-red-300" : "text-zinc-100"}`}>{formatUsd(row.profitLoss, true)}</td>
              {stockOnly && <td className="p-2.5 text-zinc-200">{row.stockOnlyProfitLoss !== undefined && formatUsd(row.stockOnlyProfitLoss, true)}</td>}
              <td className="p-2.5 text-zinc-300">{row.modeledAssignment ? "Yes" : "No"}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </>
  );
}
