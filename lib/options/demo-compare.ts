import type { DemoChainSnapshot } from "./chain";
import { analyzeDemoContract } from "./demo-payoff";
import { parseUsd } from "./money";

type DemoAnalysis = NonNullable<ReturnType<typeof analyzeDemoContract>>;

/** Separate one-contract outcomes, not legs or a combined position. */
export function compareDemoExpirations(
  snapshot: DemoChainSnapshot,
  contractIds: readonly [string, string],
  scenarioPrice: string,
) {
  const price = parseUsd(scenarioPrice);
  if (price === null) return { ok: false as const, reason: "invalid-price" as const };

  const [first, second] = contractIds.map((id) => analyzeDemoContract(snapshot, id, scenarioPrice));
  if (!first || !second ||
    first.right !== second.right ||
    parseUsd(first.contract.strike) !== parseUsd(second.contract.strike) ||
    first.contract.expiry === second.contract.expiry) {
    return { ok: false as const, reason: "unavailable-pair" as const };
  }

  function toOutcome(analysis: DemoAnalysis) {
    const scenario = analysis.data.scenarios.find((candidate) => candidate.price === price);
    return scenario ? { ...analysis, scenario } : null;
  }
  const [earlier, later] = first.contract.expiry < second.contract.expiry ? [first, second] : [second, first];
  const earlierOutcome = toOutcome(earlier);
  const laterOutcome = toOutcome(later);
  if (!earlierOutcome || !laterOutcome) {
    return { ok: false as const, reason: "unavailable-pair" as const };
  }
  return { ok: true as const, outcomes: [earlierOutcome, laterOutcome] as const };
}
