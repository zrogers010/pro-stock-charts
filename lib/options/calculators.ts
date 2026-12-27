import { parseUsd } from "./money";
import { modelExpiration } from "./payoff";

export const STANDARD_MULTIPLIER = 100;
const MAX_CONTRACTS = 10_000;
const MAX_SCENARIOS = 256;
const ZERO = BigInt(0);

type CommonInputs = {
  strike: string;
  premiumPerShare: string;
  contracts: number;
  /** Total position fees in USD; pass "0" explicitly for a fee-free model. */
  entryFee: string;
  assignmentFee: string;
};

export type CashSecuredPutInput = CommonInputs & { underlyingReference: string };
export type CoveredCallInput = CommonInputs & {
  stockReference: string;
  stockReferenceKind: "cost-basis" | "market-price";
  /** Eligible, uncommitted shares in the hypothetical position, or null if unknown. */
  availableShares: number | null;
};

type Field = keyof CommonInputs
  | "underlyingReference"
  | keyof Omit<CoveredCallInput, keyof CommonInputs>
  | "scenarioPrices"
  | `scenarioPrices.${number}`;

type ValidationIssue = {
  field: Field;
  code: "invalid_decimal" | "must_be_positive" | "invalid_quantity" | "invalid_reference_kind" | "too_many_scenarios";
};

function failure(issues: ValidationIssue[]) {
  return { ok: false as const, issues };
}

function readPrice(issues: ValidationIssue[], field: Field, value: string, positive = false) {
  const parsed = parseUsd(value);
  if (parsed === null) {
    issues.push({ field, code: "invalid_decimal" });
    return null;
  }
  if (positive && parsed === ZERO) {
    issues.push({ field, code: "must_be_positive" });
    return null;
  }
  return parsed;
}

function readPosition(input: CommonInputs, scenarioPrices: readonly string[], issues: ValidationIssue[]) {
  const strike = readPrice(issues, "strike", input.strike, true);
  const premium = readPrice(issues, "premiumPerShare", input.premiumPerShare);
  const entryFee = readPrice(issues, "entryFee", input.entryFee);
  const assignmentFee = readPrice(issues, "assignmentFee", input.assignmentFee);
  const validContracts = Number.isInteger(input.contracts) && input.contracts >= 1 && input.contracts <= MAX_CONTRACTS;
  if (!validContracts) issues.push({ field: "contracts", code: "invalid_quantity" });

  const prices: bigint[] = [];
  if (scenarioPrices.length > MAX_SCENARIOS) {
    issues.push({ field: "scenarioPrices", code: "too_many_scenarios" });
  } else {
    for (let i = 0; i < scenarioPrices.length; i++) {
      const price = readPrice(issues, `scenarioPrices.${i}`, scenarioPrices[i]);
      if (price !== null) prices.push(price);
    }
  }

  if (issues.length || !validContracts || strike === null || premium === null || entryFee === null || assignmentFee === null) {
    return null;
  }

  const shareCount = input.contracts * STANDARD_MULTIPLIER;
  const shares = BigInt(shareCount);
  return { shareCount, shares, strike, premium, grossPremium: premium * shares, entryFee, assignmentFee, prices };
}

/** Hypothetical expiration only; does not model broker buying power or early assignment. */
export function analyzeCashSecuredPut(input: CashSecuredPutInput, scenarioPrices: readonly string[] = []) {
  const issues: ValidationIssue[] = [];
  const position = readPosition(input, scenarioPrices, issues);
  const underlyingReference = readPrice(issues, "underlyingReference", input.underlyingReference, true);
  if (!position || underlyingReference === null) return failure(issues);

  const { shareCount, shares, strike, premium, grossPremium, entryFee, assignmentFee, prices } = position;
  const payoff = { strategy: "put" as const, strike, shares, grossPremium, entryFee, assignmentFee, reference: strike };
  const summary = modelExpiration(payoff, prices);
  const breakeven = summary.breakevens.length === 1 ? summary.breakevens[0] : undefined;
  const breakevenBuffer = breakeven?.kind === "point" ? {
    numerator: underlyingReference * breakeven.price.denominator - breakeven.price.numerator,
    denominator: underlyingReference * breakeven.price.denominator,
  } : null;

  return {
    ok: true as const,
    value: {
      assignmentShares: shareCount,
      grossCollateral: strike * shares,
      grossPremium,
      netEntryPremium: grossPremium - entryFee,
      grossPremiumToCollateral: { numerator: premium, denominator: strike },
      breakevenBuffer,
      ...summary,
    },
  };
}

/** Coverage is based solely on caller-supplied hypothetical shares. */
export function analyzeCoveredCall(input: CoveredCallInput, scenarioPrices: readonly string[] = []) {
  const issues: ValidationIssue[] = [];
  const position = readPosition(input, scenarioPrices, issues);
  const reference = readPrice(issues, "stockReference", input.stockReference, true);
  const { availableShares, stockReferenceKind } = input;
  if (availableShares !== null && (!Number.isSafeInteger(availableShares) || availableShares < 0)) {
    issues.push({ field: "availableShares", code: "invalid_quantity" });
  }
  if (stockReferenceKind !== "cost-basis" && stockReferenceKind !== "market-price") {
    issues.push({ field: "stockReferenceKind", code: "invalid_reference_kind" });
  }
  if (!position || reference === null || issues.length) return failure(issues);

  const { shareCount, strike, premium, grossPremium, shares, entryFee, assignmentFee, prices } = position;
  if (availableShares === null || availableShares < shareCount) {
    return {
      ok: true as const,
      value: {
        coverage: availableShares === null ? "unknown" as const : "insufficient" as const,
        requiredShares: shareCount,
      },
    };
  }

  const payoff = { strategy: "call" as const, strike, shares, grossPremium, entryFee, assignmentFee, reference };
  const { scenarios, ...summary } = modelExpiration(payoff, prices);
  return {
    ok: true as const,
    value: {
      coverage: "confirmed-in-model" as const,
      coveredShares: shareCount,
      stockReferenceKind,
      stockReferenceExposure: reference * shares,
      grossAssignmentProceeds: strike * shares,
      grossPremium,
      netEntryPremium: grossPremium - entryFee,
      grossPremiumToStockReference: { numerator: premium, denominator: reference },
      ...summary,
      scenarios: scenarios.map((scenario) => ({
        ...scenario,
        stockOnlyProfitLoss: (scenario.price - reference) * shares,
      })),
    },
  };
}
