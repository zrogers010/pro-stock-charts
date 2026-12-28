import { deliveryShares, readPlannerInputs } from "./planner-inputs";

export const wheelExample = {
  putStrike: "20", putPremium: "0.40", putFee: "1", putAssignmentFee: "5", putExpiryPrice: "18",
  putExit: "expiration", putDays: "14", putClosePremium: "0.25", putCloseFee: "1",
  callExit: "expiration", waitDays: "7", callDays: "14", callStrike: "22", callPremium: "0.60",
  callFee: "1", callAssignmentFee: "5", callStockPrice: "23",
  callClosingPrice: "0.30", callCloseFee: "1",
};

export type WheelInput = Record<keyof typeof wheelExample, string>;

const zero = BigInt(0);
const shares = deliveryShares(BigInt(1));
const maxDaysPerStage = 3650;

/** One hypothetical short put, followed by one covered call only if the put is assigned. */
export function simulateWheel(input: WheelInput) {
  const { amount, quantity, errors } = readPlannerInputs(input);
  const { putExit, callExit } = input;
  if (putExit !== "expiration" && putExit !== "close") errors.putExit = "Choose how the put ends.";
  const putStrike = amount("putStrike", { positive: true });
  const putPremium = amount("putPremium");
  const putFee = amount("putFee");
  const putDays = quantity("putDays", 0, maxDaysPerStage);
  const putExpiryPrice = putExit === "expiration" ? amount("putExpiryPrice") : null;
  const putAssigned = putExpiryPrice !== null && putStrike !== null && putExpiryPrice < putStrike;
  const putAssignmentFee = putAssigned ? amount("putAssignmentFee") : zero;
  const putClosePremium = putExit === "close" ? amount("putClosePremium") : zero;
  const putCloseFee = putExit === "close" ? amount("putCloseFee") : zero;
  if (Object.keys(errors).length || putStrike === null || putPremium === null || putFee === null || putDays === null ||
    putAssignmentFee === null || putClosePremium === null || putCloseFee === null) {
    return { ok: false as const, errors, showCall: false };
  }
  const collateral = putStrike * shares;
  const putCredit = putPremium * shares - putFee;
  const putCloseDebit = putExit === "close" ? putClosePremium * shares + putCloseFee : null;
  const putRealized = putCredit - (putCloseDebit ?? zero);
  const putLeg = { collateral, putCredit, putCloseDebit, putDays };
  if (!putAssigned) {
    return { ok: true as const, showCall: false, value: {
      ...putLeg, state: putExit === "close" ? "put-closed" as const : "put-expired" as const,
      purchaseDebit: null, callCredit: null, callCloseDebit: null, saleProceeds: null, callLiability: null,
      endingShares: zero, cashFlow: putRealized, shareValue: zero, profitLoss: putRealized,
      realized: putRealized, stockUnrealized: zero, callUnrealized: null, waitDays: zero, callDays: zero,
    } };
  }

  if (callExit !== "expiration" && callExit !== "close" && callExit !== "open" && callExit !== "skip") {
    errors.callExit = "Choose what happens after put assignment.";
  }
  const skipCall = callExit === "skip";
  const waitDays = quantity("waitDays", 0, maxDaysPerStage);
  const callDays = skipCall ? zero : quantity("callDays", 0, maxDaysPerStage);
  const stockPrice = amount("callStockPrice");
  const callStrike = skipCall ? zero : amount("callStrike", { positive: true });
  const callPremium = skipCall ? zero : amount("callPremium");
  const callFee = skipCall ? zero : amount("callFee");
  const calledAway = callExit === "expiration" && stockPrice !== null && callStrike !== null && stockPrice > callStrike;
  const callAssignmentFee = calledAway ? amount("callAssignmentFee") : zero;
  const callClosingPrice = callExit === "close" || callExit === "open" ? amount("callClosingPrice") : zero;
  const callCloseFee = callExit === "close" ? amount("callCloseFee") : zero;
  if (Object.keys(errors).length || waitDays === null || callDays === null || stockPrice === null || callStrike === null ||
    callPremium === null || callFee === null || callAssignmentFee === null || callClosingPrice === null || callCloseFee === null) {
    return { ok: false as const, errors, showCall: true };
  }

  const purchaseDebit = collateral + putAssignmentFee;
  const callCredit = skipCall ? null : callPremium * shares - callFee;
  const callCloseDebit = callExit === "close" ? callClosingPrice * shares + callCloseFee : null;
  const callLiability = callExit === "open" ? callClosingPrice * shares : null;
  const saleProceeds = calledAway ? callStrike * shares - callAssignmentFee : null;
  const cashFlow = putRealized - purchaseDebit + (callCredit ?? zero) - (callCloseDebit ?? zero) + (saleProceeds ?? zero);
  const endingShares = calledAway ? zero : shares;
  const shareValue = endingShares * stockPrice;
  const realized = putRealized + (callExit === "open" ? zero : (callCredit ?? zero) - (callCloseDebit ?? zero)) +
    (saleProceeds === null ? zero : saleProceeds - purchaseDebit);
  const stockUnrealized = saleProceeds === null ? shareValue - purchaseDebit : zero;
  const callUnrealized = callLiability === null ? null : (callCredit ?? zero) - callLiability;
  const state = calledAway ? "shares-sold" : callExit === "open" ? "call-open" : callExit === "close" ? "call-closed" :
    skipCall ? "no-call" : "shares-held";

  return { ok: true as const, showCall: true, value: {
    ...putLeg, state, purchaseDebit, callCredit, callCloseDebit, saleProceeds, callLiability,
    endingShares, cashFlow, shareValue, waitDays, callDays, realized, stockUnrealized, callUnrealized,
    profitLoss: cashFlow + shareValue - (callLiability ?? zero),
  } as const };
}
