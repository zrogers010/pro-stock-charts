"use client";

import { rollScenarios } from "@/lib/options/planner-scenarios";
import { formatUsd } from "@/lib/options/presentation";
import { analyzeRoll, type RollInput } from "@/lib/options/roll";
import ExpirationScenarios, { Breakevens, OptionMetrics } from "./ExpirationScenarios";
import { numberFormat, PlannerField, plannerGrid, PlannerLayout, usePlanner } from "./PlannerForm";

export default function RollCalculator() {
  const planner = usePlanner(rollScenarios);
  const { strategy, input, setField } = planner;
  const roll = analyzeRoll(strategy, input);
  const isPut = strategy === "put";
  function field(key: keyof RollInput, label: string, integer = false, hint?: string) {
    return <PlannerField label={label} value={input[key]} onChange={(value) => setField(key, value)}
      integer={integer} hint={hint} error={roll.ok ? undefined : roll.errors[key]} />;
  }
  const result = roll.ok ? roll.value : null;

  return (
    <PlannerLayout planner={planner} valid={roll.ok} assumptions="Same underlying, strategy and number of contracts on both legs. Standard 100-share contracts only; all fees are position totals."
      form={<>
        <div className={plannerGrid}>
          {field("contracts", "Contracts per leg", true)}
          {field("reference", "Stock price reference ($)", false, isPut ? "Sets the scenario range." : "Use a manual market reference to compare the replacement at expiration.")}
        </div>
        <fieldset className={`${plannerGrid} border-t border-zinc-800`}>
          <legend className="mb-3 pr-2 font-semibold text-white">Existing option</legend>
          <PlannerField label="Existing option status" value={input.oldStatus} onChange={(value) => setField("oldStatus", value)}
            options={[["open", "Open"], ["expired", "Expired"], ["assigned", "Assigned"]]} error={roll.ok ? undefined : roll.errors.oldStatus} />
          {field("oldStrike", "Existing strike ($)")}
          {field("oldDays", "Existing calendar days to expiration", true)}
          {field("originalPremium", "Original premium received per share ($)")}
          {field("originalFee", "Original opening fees ($)")}
          {field("closePremium", "Buy-to-close cost per share ($)")}
          {field("closeFee", "Closing fees ($)")}
        </fieldset>
        <fieldset className={`${plannerGrid} border-t border-zinc-800`}>
          <legend className="mb-3 pr-2 font-semibold text-white">Replacement option</legend>
          {field("newStrike", "Replacement strike ($)")}
          {field("newDays", "Replacement calendar days to expiration", true, "Count both legs from the same date.")}
          {field("newPremium", "Replacement premium received per share ($)")}
          {field("newFee", "Replacement opening fees ($)")}
          {field("newAssignmentFee", "Replacement assignment fees ($)")}
          {field("scenarioPrice", "Scenario stock price at replacement expiration ($)")}
          {!isPut && field("eligibleShares", "Eligible shares after closing the old call", true,
            "Count only shares free to cover the replacement. Leave blank if unknown.")}
        </fieldset>
      </>}
      results={result && (result.kind === "modeled" ? <>
        <h3 className="font-semibold text-white">Cash flow and realized P/L</h3>
        <OptionMetrics metrics={[
          ["Original opening credit (gross)", formatUsd(result.originalCredit)],
          ["Buy-to-close debit (before fees)", formatUsd(result.closingDebit)],
          ["Roll cash flow before fees", formatUsd(result.grossRollCashFlow, true)],
          ["Net roll cash flow", formatUsd(result.netRollCashFlow, true)],
          ["Realized P/L on old option", formatUsd(result.realizedOldProfitLoss, true)],
          ["New opening credit (gross)", formatUsd(result.openingCredit)],
        ]} />
        <p className="text-sm leading-relaxed text-zinc-400">A roll credit isn’t realized profit. The replacement is still open, and rolling does not remove assignment risk.</p>
        <h3 className="font-semibold text-white">New position and time at risk</h3>
        <OptionMetrics metrics={[
          ["Replacement strike", formatUsd(result.newStrike)],
          ["Calendar days to expiration", `${result.oldDays} → ${result.newDays} (${result.dayChange > BigInt(0) ? "+" : ""}${result.dayChange} days)`],
          ...(isPut ? [
            ["Old → replacement gross collateral", `${formatUsd(result.oldBacking)} → ${formatUsd(result.newBacking)}`],
            ["Change in gross collateral", formatUsd(result.newBacking - result.oldBacking, true)],
          ] as [string, string][] : [
            ["Eligible shares needed for replacement", numberFormat.format(result.shares)],
            ["Stock exposure at market reference", formatUsd(result.newBacking)],
          ] as [string, string][]),
          ["Net new opening credit", formatUsd(result.netNewOpeningCredit, true)],
          [isPut ? "Effective stock cost per share if assigned" : "Stock reference per share after net new premium",
            formatUsd(result.replacementBasis.numerator, false, result.replacementBasis.denominator)],
          ["Replacement breakeven stock price", <Breakevens values={result.newExpiration.breakevens} />],
        ]} />
        <p className="text-sm leading-relaxed text-zinc-400">The chart and table model only the replacement at expiration. They don’t include realized P/L from the old option.</p>
        <ExpirationScenarios data={result.newExpiration} />
      </> : <p role="status" className="rounded-lg border border-amber-900/70 bg-amber-950/30 p-4 text-sm text-amber-200">
        {result.kind === "unknown-coverage" ? "Replacement share coverage is unknown." : "The replacement has insufficient eligible shares."}
        {" "}Enter at least {numberFormat.format(result.requiredShares)} eligible shares to model a fully covered roll.
      </p>)}
    />
  );
}
