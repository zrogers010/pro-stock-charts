import { deliveryShares, plannerExpiration, readPlannerInputs, ZERO, type ShortStrategy } from "./planner-inputs";

export type CollateralInput = Record<
  "contracts" | "strike" | "reference" | "cash" | "eligibleShares" | "premium" | "entryFeePerContract" | "scenarioPrice",
  string
>;

/** Requested gross backing is independent of premium; it is not broker buying power. */
export function sizeCollateral(strategy: ShortStrategy, input: CollateralInput) {
  const { errors, amount, quantity } = readPlannerInputs(input);
  const contracts = quantity("contracts", 1, 10_000);
  const strike = amount("strike", { positive: true });
  const reference = strategy === "put" ? strike : amount("reference", { positive: true });
  const cash = strategy === "put" ? amount("cash", { optional: true }) : null;
  const eligible = strategy === "call" ? quantity("eligibleShares", 0, 999_999_999, true) : null;
  const premium = amount("premium", { optional: true });
  const fee = amount("entryFeePerContract");
  const scenarioPrice = amount("scenarioPrice");
  if (Object.keys(errors).length || contracts === null || strike === null ||
      reference === null || fee === null || scenarioPrice === null) {
    return { ok: false as const, errors };
  }

  const shares = deliveryShares(contracts);
  const entryFees = fee * contracts;
  const grossPremium = premium === null ? null : premium * shares;
  const unitCollateral = strike * deliveryShares(BigInt(1));
  const grossBacking = (strategy === "put" ? strike : reference) * shares;
  const capacity = strategy === "put"
    ? cash === null ? null : {
      maxContracts: cash / (unitCollateral + fee),
      remaining: cash - grossBacking - entryFees,
    }
    : eligible === null ? null : {
      maxContracts: eligible / deliveryShares(BigInt(1)),
      remaining: eligible - shares,
    };

  return { ok: true as const, value: {
    requiredShares: shares,
    grossBacking,
    entryFees,
    grossPremium,
    capacity,
    // Unknown or insufficient coverage/funding never produces a backed-position payoff.
    expiration: grossPremium !== null && capacity !== null && capacity.remaining >= ZERO
      ? plannerExpiration({
        strategy, strike, shares, grossPremium, entryFee: entryFees, assignmentFee: ZERO, reference,
        grid: { strike: input.strike, reference: strategy === "put" ? input.strike : input.reference, scenario: input.scenarioPrice },
      }) : null,
  } };
}
