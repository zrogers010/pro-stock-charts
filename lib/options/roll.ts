import { deliveryShares, plannerExpiration, readPlannerInputs, type ShortStrategy } from "./planner-inputs";

export type RollInput = Record<
  "contracts" | "oldStatus" | "oldStrike" | "oldDays" | "originalPremium" | "originalFee" | "closePremium" |
  "closeFee" | "newStrike" | "newDays" | "newPremium" | "newFee" | "newAssignmentFee" | "reference" |
  "scenarioPrice" | "eligibleShares",
  string
>;

/** Same underlying and contract count on both legs, standard physical delivery only. */
export function analyzeRoll(strategy: ShortStrategy, input: RollInput) {
  const { errors, amount, quantity } = readPlannerInputs(input);
  const contracts = quantity("contracts", 1, 10_000);
  const oldStrike = amount("oldStrike", { positive: true });
  const oldDays = quantity("oldDays", 0, 3_650);
  const originalPremium = amount("originalPremium");
  const originalFee = amount("originalFee");
  const closePremium = amount("closePremium");
  const closeFee = amount("closeFee");
  const newStrike = amount("newStrike", { positive: true });
  const newDays = quantity("newDays", 0, 3_650);
  const newPremium = amount("newPremium");
  const newFee = amount("newFee");
  const newAssignmentFee = amount("newAssignmentFee");
  const reference = amount("reference", { positive: true });
  const scenarioPrice = amount("scenarioPrice");
  const eligible = strategy === "call" ? quantity("eligibleShares", 0, 999_999_999, true) : null;

  if (input.oldStatus !== "open") errors.oldStatus = "Only a still-open option can be bought to close. Expired and assigned options cannot be rolled here.";
  if (oldStrike !== null && oldDays !== null && newStrike === oldStrike && newDays === oldDays) {
    errors.newStrike ??= "Change the strike or days to expiration. The replacement must be a different contract.";
  }
  if (Object.keys(errors).length || contracts === null || oldStrike === null || oldDays === null ||
      originalPremium === null || originalFee === null || closePremium === null || closeFee === null ||
      newStrike === null || newDays === null || newPremium === null || newFee === null ||
      newAssignmentFee === null || reference === null || scenarioPrice === null) {
    return { ok: false as const, errors };
  }

  const shares = deliveryShares(contracts);
  if (strategy === "call" && (eligible === null || eligible < shares)) {
    return { ok: true as const, value: {
      kind: eligible === null ? "unknown-coverage" as const : "insufficient-coverage" as const,
      requiredShares: shares,
    } };
  }

  const originalCredit = originalPremium * shares;
  const closingDebit = closePremium * shares;
  const openingCredit = newPremium * shares;
  return { ok: true as const, value: {
    kind: "modeled" as const,
    strategy,
    shares,
    originalCredit,
    closingDebit,
    openingCredit,
    grossRollCashFlow: openingCredit - closingDebit,
    netRollCashFlow: openingCredit - closingDebit - closeFee - newFee,
    realizedOldProfitLoss: originalCredit - closingDebit - originalFee - closeFee,
    netNewOpeningCredit: openingCredit - newFee,
    replacementBasis: {
      numerator: (strategy === "put" ? newStrike : reference) * shares - openingCredit + newFee +
        (strategy === "put" ? newAssignmentFee : BigInt(0)),
      denominator: shares,
    },
    // Breakeven for the new leg is based only on the replacement premium, fees and stock reference.
    newExpiration: plannerExpiration({
      strategy,
      shares,
      strike: newStrike,
      grossPremium: openingCredit,
      entryFee: newFee,
      assignmentFee: newAssignmentFee,
      reference,
      grid: { strike: input.newStrike, reference: input.reference, scenario: input.scenarioPrice },
    }),
    oldBacking: strategy === "put" ? oldStrike * shares : reference * shares,
    newBacking: strategy === "put" ? newStrike * shares : reference * shares,
    oldDays,
    newDays,
    dayChange: newDays - oldDays,
    newStrike,
  } };
}
