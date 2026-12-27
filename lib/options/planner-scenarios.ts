import { sizeCollateral, type CollateralInput } from "./collateral";
import type { ShortStrategy } from "./planner-inputs";
import { analyzeRoll, type RollInput } from "./roll";

type Scenario<T> = { strategy: ShortStrategy; input: T };

function planner<T extends Record<string, string>>(
  kind: "roll" | "size",
  example: (strategy: ShortStrategy) => T,
  sharedFields: (strategy: ShortStrategy) => readonly (keyof T & string)[],
  valid: (strategy: ShortStrategy, input: T) => boolean,
) {
  function scrub(strategy: ShortStrategy, from: (key: keyof T & string) => string) {
    const input = example(strategy);
    for (const key of ["cash", "eligibleShares"] as const) {
      if (key in input) (input as Record<string, string>)[key] = "";
    }
    for (const key of sharedFields(strategy)) (input as Record<string, string>)[key] = from(key);
    return input;
  }

  return {
    example,
    fragment({ strategy, input }: Scenario<T>) {
      const scrubbed = scrub(strategy, (key) => input[key]);
      if (!valid(strategy, scrubbed)) return null;
      const params = new URLSearchParams({ v: "1", tool: kind, strategy });
      for (const key of sharedFields(strategy)) params.set(key, scrubbed[key]);
      return `#${params}`;
    },
    read(fragment: string): Scenario<T> | null {
      if (!fragment.startsWith("#v=") || fragment.length > 768) return null;
      const params = new URLSearchParams(fragment.slice(1));
      const strategy = params.get("strategy");
      if ((strategy !== "put" && strategy !== "call") || params.get("v") !== "1" || params.get("tool") !== kind) return null;
      const fields = ["v", "tool", "strategy", ...sharedFields(strategy)];
      if (Array.from(params.keys()).length !== fields.length || fields.some((key) => params.getAll(key).length !== 1)) return null;
      const input = scrub(strategy, (key) => params.get(key)!);
      return valid(strategy, input) ? { strategy, input } : null;
    },
  };
}

export const rollScenarios = planner<RollInput>("roll", (strategy) => ({
  contracts: "1", oldStatus: "open", oldStrike: strategy === "put" ? "20" : "55", oldDays: "14",
  originalPremium: "1.00", originalFee: "0", closePremium: "2.50", closeFee: "0",
  newStrike: strategy === "put" ? "22" : "57", newDays: "28", newPremium: "3.00", newFee: "0",
  newAssignmentFee: "0", reference: strategy === "put" ? "21" : "50",
  scenarioPrice: strategy === "put" ? "15" : "60", eligibleShares: "100",
}), () => [
  "contracts", "oldStatus", "oldStrike", "oldDays", "originalPremium", "originalFee", "closePremium", "closeFee",
  "newStrike", "newDays", "newPremium", "newFee", "newAssignmentFee", "reference", "scenarioPrice",
], (strategy, input) => analyzeRoll(strategy, input).ok);

export const collateralScenarios = planner<CollateralInput>("size", (strategy) => ({
  contracts: "2", strike: strategy === "put" ? "20" : "55", reference: "50", cash: "4500", eligibleShares: "250",
  premium: strategy === "put" ? "0.40" : "1.20", entryFeePerContract: "1",
  scenarioPrice: strategy === "put" ? "15" : "60",
}), (strategy) => [
  "contracts", "strike", "premium", "entryFeePerContract", "scenarioPrice", ...(strategy === "call" ? ["reference" as const] : []),
], (strategy, input) => sizeCollateral(strategy, input).ok);
