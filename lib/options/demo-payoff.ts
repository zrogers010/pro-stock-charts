import { assessDemoQuote, type DemoChainSnapshot } from "./chain";
import { STANDARD_MULTIPLIER } from "./calculators";
import { calculateScenario, MAX_SCENARIO_DAYS, type ManualScenario } from "./manual-scenario";

const MS_PER_DAY = 86_400_000;

/** Match request parameters against the bounded fixture, never a provider or a default symbol. */
export function resolveDemoContract(snapshot: DemoChainSnapshot, snapshotId: unknown, contractId: unknown) {
  if (snapshotId !== snapshot.snapshotId || typeof contractId !== "string") return null;
  return snapshot.contracts.find(({ id }) => id === contractId) ?? null;
}

export function demoCalculatorPreset(snapshot: DemoChainSnapshot, snapshotId: unknown, contractId: unknown) {
  const contract = resolveDemoContract(snapshot, snapshotId, contractId);
  const reference = snapshot.underlying.price;
  if (!contract || reference === null) return null;
  const { illustrativeBid } = assessDemoQuote(snapshot, contract);
  if (illustrativeBid === null) return null;
  const days = (Date.parse(contract.expiry) - Date.parse(snapshot.sessionDate)) / MS_PER_DAY;
  const input: ManualScenario = {
    strike: contract.strike,
    premiumPerShare: illustrativeBid,
    contracts: "1",
    entryFee: "0",
    assignmentFee: "0",
    reference,
    scenarioPrice: reference,
    days: days <= MAX_SCENARIO_DAYS ? String(days) : "",
    availableShares: contract.right === "call" ? String(STANDARD_MULTIPLIER) : "",
    stockReferenceKind: "market-price",
  };
  return { contract, input };
}

/** Reuse the manual calculator engine with one fictional contract, zero fees and no holdings lookup. */
export function analyzeDemoContract(snapshot: DemoChainSnapshot, contractId: string, scenarioPrice?: string) {
  const preset = demoCalculatorPreset(snapshot, snapshot.snapshotId, contractId);
  if (!preset) return null;
  const { contract, input } = preset;
  const analysis = calculateScenario(contract.right, { ...input, scenarioPrice: scenarioPrice ?? input.scenarioPrice });
  if (analysis.horizonError || !analysis.result.ok) return null;
  if (analysis.strategy === "put") {
    return { contract, right: "put" as const, bid: input.premiumPerShare, data: analysis.result.value };
  }
  const data = analysis.result.value;
  return data.coverage === "confirmed-in-model" ? { contract, right: "call" as const, bid: input.premiumPerShare, data } : null;
}
