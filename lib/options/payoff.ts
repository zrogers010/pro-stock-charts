import type { Fraction } from "./money";

const ZERO = BigInt(0);

export type Breakeven =
  /** Numerator in USD ticks; denominator in shares. */
  | { kind: "point"; price: Fraction }
  | { kind: "upper-range"; from: bigint; includesFrom: boolean };

export type ExpirationScenario = {
  price: bigint;
  modeledAssignment: boolean;
  totalFees: bigint;
  profitLoss: bigint;
};

type Payoff = {
  strategy: "put" | "call";
  strike: bigint;
  shares: bigint;
  grossPremium: bigint;
  /** Full-position entry / assignment fees, not per-contract fees. */
  entryFee: bigint;
  assignmentFee: bigint;
  /** Strike for a put; selected stock reference per share for a call. */
  reference: bigint;
};

function evaluateExpiration(
  payoff: Payoff,
  price: bigint,
  modeledAssignment = payoff.strategy === "put" ? price < payoff.strike : price > payoff.strike,
): ExpirationScenario {
  const { strategy, strike, shares, grossPremium, entryFee, assignmentFee, reference } = payoff;
  const totalFees = entryFee + (modeledAssignment ? assignmentFee : ZERO);
  const intrinsicPerShare = strategy === "put"
    ? (modeledAssignment ? strike - price : ZERO)
    : (modeledAssignment ? price - strike : ZERO);
  const stockProfitLoss = strategy === "call" ? (price - reference) * shares : ZERO;
  return {
    price,
    modeledAssignment,
    totalFees,
    profitLoss: stockProfitLoss + grossPremium - intrinsicPerShare * shares - totalFees,
  };
}

/** Internal payoff model; the calculator validates prices and position terms. */
export function modelExpiration(payoff: Payoff, prices: readonly bigint[]) {
  const { strategy, strike, shares, grossPremium, entryFee, assignmentFee, reference } = payoff;
  const assignmentOnLinear = strategy === "put";
  const netPremium = grossPremium - entryFee;
  const linearCredit = netPremium - (assignmentOnLinear ? assignmentFee : ZERO);
  const flatProfitLoss = strategy === "put"
    ? netPremium
    : (strike - reference) * shares + netPremium - assignmentFee;

  // Solve the linear segment exactly and keep it only if it lies on that segment.
  const numerator = reference * shares - linearCredit;
  const atStrike = strike * shares;
  const breakevens: Breakeven[] = [];
  if (numerator >= ZERO && (numerator < atStrike || (!assignmentOnLinear && numerator === atStrike))) {
    breakevens.push({ kind: "point", price: { numerator, denominator: shares } });
  }
  if (flatProfitLoss === ZERO) {
    breakevens.push({ kind: "upper-range", from: strike, includesFrom: assignmentOnLinear });
  }

  // A modeled assignment fee can make the curve discontinuous at the strike.
  const profitLossAtZero = evaluateExpiration(payoff, ZERO).profitLoss;
  const maximumExpirationProfitLoss = evaluateExpiration(payoff, strike).profitLoss;
  const minimumExpirationProfitLoss = profitLossAtZero < flatProfitLoss
    ? profitLossAtZero
    : flatProfitLoss;
  return {
    breakevens,
    profitLossAtZero,
    maximumExpirationProfitLoss,
    minimumExpirationProfitLoss,
    strikePayoff: {
      price: strike,
      at: maximumExpirationProfitLoss,
      // One-sided limits at the strike, for charts that must not connect a fee jump.
      below: evaluateExpiration(payoff, strike, assignmentOnLinear).profitLoss,
      above: evaluateExpiration(payoff, strike, !assignmentOnLinear).profitLoss,
    },
    scenarios: prices.map((price) => evaluateExpiration(payoff, price)),
  };
}
