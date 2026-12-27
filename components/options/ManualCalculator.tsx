"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  calculateScenario, exampleScenario, MAX_SCENARIO_DAYS, readScenarioFragment, scenarioFragment,
  type ManualScenario, type Strategy,
} from "@/lib/options/manual-scenario";
import { STANDARD_MULTIPLIER } from "@/lib/options/calculators";
import type { Breakeven } from "@/lib/options/payoff";
import { formatRatio, formatUsd } from "@/lib/options/presentation";
import ExpirationScenarios, { Breakevens, OptionMetrics, type ExpirationData } from "./ExpirationScenarios";

const sharesFormat = new Intl.NumberFormat("en-US");
const inputClass = "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";
const buttonClass = "rounded-lg border border-zinc-700 px-3 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-50";

const errors = {
  invalid_decimal: "Enter a nonnegative amount with up to 9 whole and 4 decimal digits.",
  must_be_positive: "Enter an amount greater than zero.",
  invalid_quantity: "Enter a valid whole number.",
  invalid_reference_kind: "Choose a stock reference.",
  too_many_scenarios: "Use fewer scenarios.",
};

const fieldAliases: Record<string, string> = {
  stockReference: "reference",
  underlyingReference: "reference",
  "scenarioPrices.0": "scenarioPrice",
};

export default function ManualCalculator({ strategy, demoPreset }: { strategy: Strategy; demoPreset?: ManualScenario }) {
  const [state, setState] = useState(() => demoPreset ?? exampleScenario(strategy));
  const [source, setSource] = useState<"example" | "shared" | "edited">("example");
  const [status, setStatus] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const calculation = calculateScenario(strategy, state);
  const { result, horizonError } = calculation;
  const fieldErrors: Record<string, string> = {};
  if (!result.ok) {
    for (const { field, code } of result.issues) {
      fieldErrors[fieldAliases[field] ?? field] = field === "contracts"
        ? "Enter 1 to 10,000 contracts."
        : errors[code];
    }
  }
  if (horizonError) fieldErrors.days = `Enter 0 to ${sharesFormat.format(MAX_SCENARIO_DAYS)} whole days, or leave this blank.`;

  useEffect(() => {
    function load(hash: string) {
      if (!hash.startsWith("#v=")) return;
      const restored = readScenarioFragment(strategy, hash);
      setShareUrl("");
      if (!restored) {
        setStatus("The scenario link is invalid or unsupported. Inputs were not changed.");
        return;
      }
      setState(restored);
      setSource("shared");
      setStatus("Shared inputs loaded.");
    }

    load(window.location.hash);
    const onHashChange = () => load(window.location.hash);
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [strategy]);

  function setField<K extends keyof ManualScenario>(key: K, value: ManualScenario[K]) {
    setState((previous) => ({ ...previous, [key]: value }));
    setSource("edited");
    setShareUrl("");
    setStatus("");
  }

  function reset() {
    if (window.location.hash.startsWith("#v=")) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    setState(demoPreset ?? exampleScenario(strategy));
    setSource("example");
    setShareUrl("");
    setStatus(demoPreset ? "Original demo inputs restored." : "Hypothetical example restored.");
  }

  async function share() {
    const fragment = scenarioFragment(strategy, state);
    if (!fragment) return;
    const url = new URL(window.location.pathname, window.location.origin);
    url.hash = fragment;
    setShareUrl(url.href);
    try {
      await navigator.clipboard.writeText(url.href);
      setStatus("Scenario link copied.");
    } catch {
      setStatus("Select and copy the scenario link below.");
    }
  }

  function input(key: Exclude<keyof ManualScenario, "stockReferenceKind">, label: string, integer = false, hint?: string) {
    const error = fieldErrors[key];
    const helpId = `manual-${key}-help`;
    return (
      <label className="block space-y-1.5 text-sm font-medium text-zinc-200">
        <span>{label}</span>
        <input
          type="text" inputMode={integer ? "numeric" : "decimal"} value={state[key]}
          onChange={(event) => setField(key, event.target.value)}
          aria-invalid={Boolean(error)} aria-describedby={error || hint ? helpId : undefined}
          autoComplete="off" maxLength={integer ? 16 : 14} className={inputClass}
        />
        {(error || hint) && <span id={helpId} className={`block text-xs ${error ? "text-red-300" : "text-zinc-400"}`}>{error ?? hint}</span>}
      </label>
    );
  }

  const sourceLabel = demoPreset
    ? { example: "Demo snapshot inputs", shared: "Shared demo scenario", edited: "Edited demo scenario" }
    : { example: "Hypothetical example", shared: "Shared hypothetical scenario", edited: "Hypothetical scenario" };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
      <section aria-labelledby="scenario-inputs" className="min-w-0 space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="scenario-inputs" className="text-xl font-semibold text-white">Scenario inputs</h2>
            <span className="rounded-full bg-blue-950 px-2.5 py-1 text-xs font-medium text-blue-200">
              {sourceLabel[source]}
            </span>
          </div>
          <p className="mt-2 text-sm text-zinc-400">USD · {STANDARD_MULTIPLIER} shares per standard contract · fees are totals for the position.</p>
        </div>
        {strategy === "call" && (
          <label className="block space-y-1.5 text-sm font-medium text-zinc-200">
            <span>Stock reference type</span>
            <select className={inputClass} value={state.stockReferenceKind}
              onChange={(event) => setField("stockReferenceKind", event.target.value === "market-price" ? "market-price" : "cost-basis")}>
              <option value="cost-basis">Acquisition cost basis</option>
              <option value="market-price">{demoPreset ? "Scenario market reference (fictional)" : "Current market reference (manual)"}</option>
            </select>
          </label>
        )}
        <div className="grid gap-4 min-[380px]:grid-cols-2">
          {input("reference", strategy === "put" ? "Starting stock price ($)" : "Stock reference per share ($)")}
          {input("strike", "Strike per share ($)")}
          {input("premiumPerShare", "Premium received per share ($)")}
          {input("contracts", "Contracts", true)}
          {strategy === "call" && input("availableShares", "Eligible shares available", true, demoPreset
            ? "Enter fictional shares only. Shared links don’t carry share counts."
            : "Shares not already committed to another call. Leave blank if unknown.")}
          {input("days", "Days to expiration (optional)", true, "Context only; does not change expiration P/L.")}
          {input("entryFee", "Entry fees ($)")}
          {input("assignmentFee", "Assignment fees ($)")}
          {input("scenarioPrice", "Scenario stock price at expiration ($)")}
        </div>
        <div className="space-y-2 border-t border-zinc-800 pt-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} onClick={reset}>{demoPreset ? "Reset to demo inputs" : "Reset example"}</button>
            <button type="button" className={buttonClass} onClick={share} disabled={!result.ok || horizonError}>Copy scenario link</button>
          </div>
          <p className="text-xs leading-relaxed text-zinc-400">Share hypothetical inputs only. Available share counts aren’t included.</p>
          <p role="status" className="text-sm text-zinc-300">{status}</p>
          {shareUrl && <input readOnly aria-label="Scenario link" className={inputClass} value={shareUrl} onFocus={(event) => event.target.select()} />}
        </div>
      </section>
      <section aria-labelledby="expiration-results" className="min-w-0 space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-6">
        <h2 id="expiration-results" className="text-xl font-semibold text-white">Modeled expiration results</h2>
        {horizonError || !calculation.result.ok ? (
          <p className="text-sm text-zinc-300">Correct the highlighted inputs to see your results.</p>
        ) : calculation.strategy === "put" ? (
          <Results data={calculation.result.value} metrics={[
            ["Gross strike collateral", formatUsd(calculation.result.value.grossCollateral)],
            ["Shares bought if assigned", sharesFormat.format(calculation.result.value.assignmentShares)],
            ["Gross premium / collateral", formatRatio(calculation.result.value.grossPremiumToCollateral)],
            ["Breakeven buffer vs. starting price", calculation.result.value.breakevenBuffer
              ? formatRatio(calculation.result.value.breakevenBuffer) : "Not applicable"],
          ]} />
        ) : calculation.result.value.coverage !== "confirmed-in-model" ? (
          <p role="status" className="rounded-lg border border-amber-900/70 bg-amber-950/30 p-4 text-sm text-amber-200">
            {calculation.result.value.coverage === "unknown" ? "Share coverage is unknown." : "This scenario has insufficient eligible shares."}
            {" "}Enter at least {sharesFormat.format(calculation.result.value.requiredShares)} eligible shares to model a fully covered call.
          </p>
        ) : (
          <Results stockOnly data={calculation.result.value} metrics={[
            ["Covered shares", sharesFormat.format(calculation.result.value.coveredShares)],
            [calculation.result.value.stockReferenceKind === "cost-basis" ? "Stock exposure at cost basis" : "Stock exposure at market reference",
              formatUsd(calculation.result.value.stockReferenceExposure)],
            ["Gross premium / stock reference", formatRatio(calculation.result.value.grossPremiumToStockReference)],
            ["Gross stock proceeds if assigned", formatUsd(calculation.result.value.grossAssignmentProceeds)],
          ]} />
        )}
      </section>
    </div>
  );
}

type ResultsData = ExpirationData & {
  grossPremium: bigint;
  netEntryPremium: bigint;
  breakevens: Breakeven[];
  maximumExpirationProfitLoss: bigint;
  minimumExpirationProfitLoss: bigint;
};

function Results({ data, metrics, stockOnly = false }: { data: ResultsData; metrics: [string, ReactNode][]; stockOnly?: boolean }) {
  return (
    <>
      <OptionMetrics metrics={[
        ...metrics,
        ["Gross premium", formatUsd(data.grossPremium)],
        ["Net premium after entry fees", formatUsd(data.netEntryPremium, true)],
        ["Breakeven stock price", <Breakevens values={data.breakevens} />],
        ["Highest modeled expiration P/L", formatUsd(data.maximumExpirationProfitLoss, true)],
        ["Lowest modeled expiration P/L", formatUsd(data.minimumExpirationProfitLoss, true)],
      ]} />
      <ExpirationScenarios data={data} stockOnly={stockOnly} />
    </>
  );
}
