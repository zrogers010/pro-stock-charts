import { analyzeCashSecuredPut, analyzeCoveredCall } from "./calculators";
import { scenarioGrid } from "./presentation";

export type Strategy = "put" | "call";
export const MAX_SCENARIO_DAYS = 3650;
export type ManualScenario = {
  strike: string;
  premiumPerShare: string;
  contracts: string;
  entryFee: string;
  assignmentFee: string;
  reference: string;
  scenarioPrice: string;
  days: string;
  availableShares: string;
  stockReferenceKind: "cost-basis" | "market-price";
};

const shareFields = [
  "strike", "premiumPerShare", "contracts", "entryFee", "assignmentFee", "reference", "scenarioPrice", "days",
] as const;

export function exampleScenario(strategy: Strategy): ManualScenario {
  return {
    strike: strategy === "put" ? "20" : "55",
    premiumPerShare: strategy === "put" ? "0.40" : "1.20",
    contracts: "1",
    entryFee: "0",
    assignmentFee: "0",
    reference: strategy === "put" ? "21" : "50",
    scenarioPrice: strategy === "put" ? "15" : "60",
    days: "14",
    availableShares: "100",
    stockReferenceKind: "cost-basis",
  };
}

function whole(value: string) {
  return value !== "" && value.length <= 16 && !/\D/.test(value) ? Number(value) : NaN;
}

export function calculateScenario(strategy: Strategy, state: ManualScenario) {
  const { strike, premiumPerShare, contracts, entryFee, assignmentFee, reference, scenarioPrice, availableShares, stockReferenceKind } = state;
  const core = { strike, premiumPerShare, contracts: whole(contracts), entryFee, assignmentFee };
  const prices = scenarioGrid(strike, reference, scenarioPrice);
  const days = whole(state.days);
  const horizonError = state.days !== "" && (!Number.isInteger(days) || days > MAX_SCENARIO_DAYS);
  if (strategy === "put") {
    return { strategy, horizonError, result: analyzeCashSecuredPut({ ...core, underlyingReference: reference }, prices) };
  }
  return {
    strategy,
    horizonError,
    result: analyzeCoveredCall({
      ...core,
      stockReference: reference,
      stockReferenceKind,
      availableShares: availableShares === "" ? null : whole(availableShares),
    }, prices),
  };
}

/** Share only modeled inputs, never the number of shares the visitor says they hold. */
export function scenarioFragment(strategy: Strategy, state: ManualScenario) {
  const { horizonError, result } = calculateScenario(strategy, state);
  if (horizonError || !result.ok) return null;
  const params = new URLSearchParams({ v: "1", strategy });
  for (const key of shareFields) params.set(key, state[key]);
  if (strategy === "call") params.set("stockReferenceKind", state.stockReferenceKind);
  return `#${params}`;
}

export function readScenarioFragment(strategy: Strategy, hash: string): ManualScenario | null {
  if (!hash.startsWith("#") || hash.length > 512) return null;
  const params = new URLSearchParams(hash.slice(1));
  const allowed = new Set<string>(["v", "strategy", ...shareFields]);
  if (strategy === "call") allowed.add("stockReferenceKind");
  if (Array.from(params.keys()).length !== allowed.size ||
      Array.from(allowed).some((key) => params.getAll(key).length !== 1) ||
      params.get("v") !== "1" || params.get("strategy") !== strategy) return null;

  const state = { ...exampleScenario(strategy), availableShares: "" };
  for (const key of shareFields) state[key] = params.get(key)!;
  if (strategy === "call") {
    const ref = params.get("stockReferenceKind");
    if (ref !== "market-price" && ref !== "cost-basis") return null;
    state.stockReferenceKind = ref;
  }
  const { horizonError, result } = calculateScenario(strategy, state);
  return !horizonError && result.ok ? state : null;
}
