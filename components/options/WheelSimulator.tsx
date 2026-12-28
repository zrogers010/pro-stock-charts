"use client";

import { formatUsd } from "@/lib/options/presentation";
import { simulateWheel, wheelExample, type WheelInput } from "@/lib/options/wheel";
import { useState } from "react";
import { OptionMetrics } from "./ExpirationScenarios";
import { numberFormat, PlannerField, plannerGrid } from "./PlannerForm";

const panel = "min-w-0 space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-6";
const outcomes = {
  "put-expired": "The put expires unassigned. No shares are bought and no call is opened.",
  "put-closed": "The put is bought back. No shares are bought and no call is opened.",
  "no-call": "The put is assigned. You hold 100 modeled shares without opening a call.",
  "shares-held": "The put is assigned. The call expires unassigned, so you still hold 100 modeled shares.",
  "shares-sold": "The put is assigned, then the shares are called away at the call strike.",
  "call-closed": "The call is bought back. You still hold 100 modeled shares.",
  "call-open": "You hold 100 modeled shares and have an open short call. The call is marked at the price you entered.",
};

export default function WheelSimulator() {
  const [input, setInput] = useState<WheelInput>(wheelExample);
  const [edited, setEdited] = useState(false);
  const [status, setStatus] = useState("");
  const result = simulateWheel(input);
  const value = result.ok ? result.value : null;

  function field(key: keyof WheelInput, label: string, { hint, integer, options }: {
    hint?: string; integer?: boolean; options?: readonly [string, string][];
  } = {}) {
    return <PlannerField label={label} value={input[key]} hint={hint} integer={integer} options={options}
      error={result.ok ? undefined : result.errors[key]}
      onChange={(next) => {
        setInput((previous) => ({ ...previous, [key]: next }));
        setEdited(true);
        setStatus("");
      }} />;
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section aria-labelledby="wheel-inputs" className={panel}>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="wheel-inputs" className="text-xl font-semibold text-white">Scenario inputs</h2>
            <span className="rounded-full bg-blue-950 px-2.5 py-1 text-xs font-medium text-blue-200">
              {edited ? "Hypothetical scenario" : "Hypothetical example"}
            </span>
          </div>
          <p className="mt-2 text-sm text-zinc-400">
            Model one standard 100-share contract per leg on the same stock. The call can only open after put assignment.
            Enter elapsed calendar days for each stage and total dollar amounts for fees.
          </p>
        </div>
        <fieldset className={`${plannerGrid} border-t border-zinc-800`}>
          <legend className="mb-3 pr-2 font-semibold text-white">1. Cash-secured put</legend>
          {field("putStrike", "Put strike ($)")}
          {field("putPremium", "Put premium per share ($)")}
          {field("putFee", "Put opening fee ($)")}
          {field("putDays", "Days in put position", { integer: true })}
          {field("putExit", "Put outcome", { options: [["expiration", "Hold to expiration"], ["close", "Buy to close"]] })}
          {input.putExit === "expiration" ? <>
            {field("putExpiryPrice", "Stock price at put expiration ($)", { hint: "The put is assigned only below the strike." })}
            {field("putAssignmentFee", "Put assignment fee ($)", { hint: "Only applied if assigned." })}
          </> : <>
            {field("putClosePremium", "Put buy-to-close price per share ($)")}
            {field("putCloseFee", "Put closing fee ($)")}
          </>}
        </fieldset>
        {result.showCall && <fieldset className={`${plannerGrid} border-t border-zinc-800`}>
          <legend className="mb-3 pr-2 font-semibold text-white">2. Covered call after put assignment</legend>
          {field("callExit", "Call outcome", { options: [
            ["expiration", "Hold to expiration"], ["close", "Buy to close"], ["open", "Leave open and mark"], ["skip", "Do not open a call"],
          ] })}
          {field("waitDays", input.callExit === "skip" ? "Days holding shares with no call" : "Days holding shares before opening call", { integer: true })}
          {field("callStockPrice", input.callExit === "expiration" ? "Stock price at call expiration ($)" : "Stock price at scenario end ($)",
            { hint: input.callExit === "expiration" ? "The call is assigned only above the strike." : "Values stock that remains in the episode." })}
          {input.callExit !== "skip" && <>
            {field("callStrike", "Call strike ($)")}
            {field("callPremium", "Call premium per share ($)")}
            {field("callFee", "Call opening fee ($)")}
            {field("callDays", "Days in call position", { integer: true })}
          </>}
          {input.callExit === "expiration" && field("callAssignmentFee", "Call assignment fee ($)", { hint: "Only applied if assigned." })}
          {input.callExit === "open" && field("callClosingPrice", "Open call mark per share ($)", { hint: "Required to value the open obligation." })}
          {input.callExit === "close" && <>
            {field("callClosingPrice", "Call buy-to-close price per share ($)")}
            {field("callCloseFee", "Call closing fee ($)")}
          </>}
        </fieldset>}
        <button type="button" className="rounded-lg border border-zinc-700 px-3 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          onClick={() => { setInput(wheelExample); setEdited(false); setStatus("Hypothetical example restored."); }}>
          Reset example
        </button>
        <p role="status" className="text-sm text-zinc-300">{status}</p>
      </section>
      <section aria-labelledby="wheel-results" className={panel}>
        <h2 id="wheel-results" className="text-xl font-semibold text-white">Modeled results</h2>
        {value ? <>
          <p role="status" className="text-sm leading-relaxed text-blue-200">{outcomes[value.state]}</p>
          <OptionMetrics metrics={[
            ["Gross put collateral (before fees)", formatUsd(value.collateral)],
            ["Net put opening cash flow", formatUsd(value.putCredit, true)],
            ...(value.putCloseDebit !== null ? [["Put buy-to-close (with fee)", formatUsd(-value.putCloseDebit, true)] as [string, string]] : []),
            ...(value.purchaseDebit !== null ? [["Shares bought at put strike (with fee)", formatUsd(-value.purchaseDebit, true)] as [string, string]] : []),
            ...(value.callCredit !== null ? [["Net call opening cash flow", formatUsd(value.callCredit, true)] as [string, string]] : []),
            ...(value.callCloseDebit !== null ? [["Call buy-to-close (with fee)", formatUsd(-value.callCloseDebit, true)] as [string, string]] : []),
            ...(value.saleProceeds !== null ? [["Shares sold at call strike (after fee)", formatUsd(value.saleProceeds, true)] as [string, string]] : []),
            ["Total net cash flow", formatUsd(value.cashFlow, true)],
            ["Days with put collateral tied up", numberFormat.format(value.putDays)],
            ["Days holding shares after put assignment", numberFormat.format(value.waitDays + value.callDays)],
            ["Shares still held", numberFormat.format(value.endingShares)],
            ["Ending value of shares held", formatUsd(value.shareValue)],
            ...(value.callLiability !== null ? [["Open call liability", formatUsd(value.callLiability)] as [string, string]] : []),
            ["Modeled realized P/L", formatUsd(value.realized, true)],
            ["Unrealized share P/L", formatUsd(value.stockUnrealized, true)],
            ...(value.callUnrealized !== null ? [["Unrealized call P/L", formatUsd(value.callUnrealized, true)] as [string, string]] : []),
            ["Total modeled episode P/L", formatUsd(value.profitLoss, true)],
          ]} />
          <p className="text-sm leading-relaxed text-zinc-400">
            Total P/L adds ending share value to net cash flow and subtracts any marked call liability. Realized and
            unrealized amounts are for this economic model, not tax reporting.
          </p>
        </> : <p role="status" className="text-sm text-zinc-300">Correct the highlighted inputs to see your results.</p>}
      </section>
    </div>
  );
}
