"use client";

import { sizeCollateral, type CollateralInput } from "@/lib/options/collateral";
import { collateralScenarios } from "@/lib/options/planner-scenarios";
import { formatUsd } from "@/lib/options/presentation";
import ExpirationScenarios, { Breakevens, OptionMetrics } from "./ExpirationScenarios";
import { numberFormat, PlannerField, plannerGrid, PlannerLayout, usePlanner } from "./PlannerForm";

const zero = BigInt(0);

export default function CollateralCalculator() {
  const planner = usePlanner(collateralScenarios);
  const { strategy, input, setField } = planner;
  const isPut = strategy === "put";
  const sizing = sizeCollateral(strategy, input);
  function field(key: keyof CollateralInput, label: string, integer = false, hint?: string) {
    return <PlannerField label={label} value={input[key]} onChange={(value) => setField(key, value)}
      integer={integer} hint={hint} error={sizing.ok ? undefined : sizing.errors[key]} />;
  }
  const result = sizing.ok ? sizing.value : null;
  const capacity = result?.capacity;
  const shortfall = capacity !== null && capacity !== undefined && capacity.remaining < zero;

  return (
    <PlannerLayout planner={planner} valid={sizing.ok} assumptions="Standard 100-share contracts. Required backing is calculated before any premium. Broker buying power can differ."
      form={<div className={plannerGrid}>
        {field("contracts", "Requested contracts", true)}
        {field("strike", "Strike per share ($)")}
        {isPut ? field("cash", "Available cash ($)", false, "Enter hypothetical uncommitted cash, or leave blank.")
          : field("eligibleShares", "Eligible shares available", true, "Enter hypothetical uncommitted shares, or leave blank.")}
        {!isPut && field("reference", "Stock price reference ($)", false, "Use a manual market reference to value your shares.")}
        {field("premium", "Premium received per share ($, optional)")}
        {field("entryFeePerContract", "Opening fee per contract ($)")}
        {field("scenarioPrice", "Scenario stock price at expiration ($)")}
      </div>}
      results={result && <>
        <OptionMetrics metrics={[
          [isPut ? "Gross strike collateral required" : "Stock exposure at market reference", formatUsd(result.grossBacking)],
          [isPut ? "Shares bought if assigned" : "Shares required for coverage", numberFormat.format(result.requiredShares)],
          ["Total opening fees", formatUsd(result.entryFees)],
          ["Gross premium (not counted toward capacity)", result.grossPremium === null ? "Not entered" : formatUsd(result.grossPremium)],
          ...(capacity ? [
            [isPut ? "Maximum whole contracts after opening fees" : "Maximum whole contracts by share count",
              numberFormat.format(capacity.maxContracts)],
            [isPut ? (shortfall ? "Cash shortfall including opening fees" : "Cash left after collateral and opening fees")
              : (shortfall ? "Eligible share shortfall" : "Eligible shares remaining"),
            isPut ? formatUsd(shortfall ? -capacity.remaining : capacity.remaining)
              : numberFormat.format(shortfall ? -capacity.remaining : capacity.remaining)],
          ] as [string, string][] : []),
        ]} />
        <p className="text-sm leading-relaxed text-zinc-400">
          {isPut ? "Opening fees are included in the cash capacity check, but not in gross strike collateral."
            : "Opening fees are shown separately. Share capacity does not check whether you have enough cash to pay those fees."}
        </p>
        {!capacity ? (
          <p role="status" className="text-sm text-amber-200">Enter available {isPut ? "cash" : "eligible shares"} to check capacity.</p>
        ) : shortfall ? (
          <p role="status" className="text-sm text-amber-200">There {isPut ? "is not enough cash" : "are not enough eligible shares"} to back the requested position.</p>
        ) : result.expiration ? <>
          <h3 className="font-semibold text-white">Requested position at expiration</h3>
          <OptionMetrics metrics={[["Breakeven stock price", <Breakevens values={result.expiration.breakevens} />]]} />
          <p className="text-sm text-zinc-400">This sizing scenario models opening fees only; it assumes zero assignment fees.</p>
          <ExpirationScenarios data={result.expiration} />
        </> : (
          <p className="text-sm text-zinc-400">Enter a premium to see the expiration payoff for the requested position.</p>
        )}
      </>}
    />
  );
}
