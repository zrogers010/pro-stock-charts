import { assessDemoQuote, type DemoChainSnapshot } from "./chain";
import { STANDARD_MULTIPLIER } from "./calculators";
import { calculateScenario } from "./manual-scenario";

/** Reuse the manual calculator engine with one fictional contract, zero fees and no holdings lookup. */
export function analyzeDemoContract(snapshot: DemoChainSnapshot, contractId: string) {
  const contract = snapshot.contracts.find(({ id }) => id === contractId);
  const reference = snapshot.underlying.price;
  if (!contract || reference === null) return null;
  const { illustrativeBid } = assessDemoQuote(snapshot, contract);
  if (illustrativeBid === null) return null;

  const analysis = calculateScenario(contract.right, {
    strike: contract.strike,
    premiumPerShare: illustrativeBid,
    contracts: "1",
    entryFee: "0",
    assignmentFee: "0",
    reference,
    scenarioPrice: reference,
    days: "",
    availableShares: String(STANDARD_MULTIPLIER),
    stockReferenceKind: "market-price",
  });
  if (!analysis.result.ok) return null;
  if (analysis.strategy === "put") {
    return { right: "put" as const, bid: illustrativeBid, data: analysis.result.value };
  }
  const data = analysis.result.value;
  return data.coverage === "confirmed-in-model" ? { right: "call" as const, bid: illustrativeBid, data } : null;
}
