import { STANDARD_MULTIPLIER } from "./calculators";
import { parseUsd } from "./money";
import { modelExpiration } from "./payoff";
import { scenarioGrid } from "./presentation";

export type ShortStrategy = "put" | "call";
export type FieldErrors<K extends string> = Partial<Record<K, string>>;
export const ZERO = BigInt(0);
const sharesPerContract = BigInt(STANDARD_MULTIPLIER);

export function readPlannerInputs<K extends string>(input: Record<K, string>) {
  const errors: FieldErrors<K> = {};
  function amount(field: K, { positive = false, optional = false } = {}) {
    if (optional && input[field] === "") return null;
    const value = parseUsd(input[field]);
    if (value === null) errors[field] = "Enter a nonnegative amount with up to 9 whole and 4 decimal digits.";
    else if (positive && value === ZERO) errors[field] = "Enter an amount greater than zero.";
    return value;
  }
  function quantity(field: K, min: number, max: number, optional = false) {
    const raw = input[field];
    if (optional && raw === "") return null;
    const value = raw && raw.length <= 9 && !/\D/.test(raw) ? Number(raw) : NaN;
    if (!Number.isInteger(value) || value < min || value > max) {
      errors[field] = `Enter a whole number from ${min.toLocaleString("en-US")} to ${max.toLocaleString("en-US")}.`;
      return null;
    }
    return BigInt(value);
  }
  return { errors, amount, quantity };
}

export function deliveryShares(contracts: bigint) {
  return contracts * sharesPerContract;
}

export function plannerExpiration({
  strategy, strike, shares, grossPremium, entryFee, assignmentFee, reference, grid,
}: {
  strategy: ShortStrategy;
  strike: bigint;
  shares: bigint;
  grossPremium: bigint;
  entryFee: bigint;
  assignmentFee: bigint;
  reference: bigint;
  grid: { strike: string; reference: string; scenario: string };
}) {
  const prices = scenarioGrid(grid.strike, grid.reference, grid.scenario)
    .map(parseUsd).filter((price): price is bigint => price !== null);
  return modelExpiration({
    strategy, strike, shares, grossPremium, entryFee, assignmentFee,
    reference: strategy === "put" ? strike : reference,
  }, prices);
}
