import { describe, expect, it } from "vitest";
import { getDemoOptionsChain } from "../providers/options-demo-provider";
import { demoCalculatorPreset, resolveDemoContract } from "./demo-payoff";
import { demoCalculatorPath, demoContractReturnPath } from "./demo-routes";
import { calculateScenario, readScenarioFragment, scenarioFragment } from "./manual-scenario";
import { parseUsd } from "./money";

const demo = getDemoOptionsChain()!;
const put = "demo-jan18-put-20";
const call = "demo-jan25-call-22";

describe("synthetic contract calculator handoff", () => {
  it("initializes the editable put from the same strike, bid and reference shown in the chain", () => {
    const preset = demoCalculatorPreset(demo, demo.snapshotId, put)!;
    expect(preset).toMatchObject({
      contract: { id: put, expiry: "2030-01-18", right: "put" },
      input: { strike: "20", premiumPerShare: "0.40", reference: "21", scenarioPrice: "21",
        days: "3", contracts: "1", entryFee: "0", assignmentFee: "0", availableShares: "" },
    });
    expect(calculateScenario("put", preset.input)).toMatchObject({
      horizonError: false, result: { ok: true, value: { grossPremium: parseUsd("40"), grossCollateral: parseUsd("2000") } },
    });
  });

  it("uses the fixture date for same-day and out-of-range calendar horizons", () => {
    const row = resolveDemoContract(demo, demo.snapshotId, put)!;
    for (const [expiry, days] of [[demo.sessionDate, "0"], ["2050-01-01", ""]]) {
      const snapshot = { ...demo, contracts: [{ ...row, expiry }] };
      expect(demoCalculatorPreset(snapshot, snapshot.snapshotId, put)?.input.days).toBe(days);
    }
  });

  it("never resolves an unknown snapshot, unknown contract, or repeated query parameter", () => {
    expect(resolveDemoContract(demo, "demo-chain-v0", put)).toBeNull();
    expect(demoCalculatorPreset(demo, "demo-chain-v0", put)).toBeNull();
    expect(demoCalculatorPreset(demo, demo.snapshotId, "AAPL")).toBeNull();
    expect(resolveDemoContract(demo, [demo.snapshotId, demo.snapshotId], put)).toBeNull();
    expect(resolveDemoContract(demo, demo.snapshotId, [put])).toBeNull();
  });

  it.each([
    "demo-jan18-put-19", "demo-jan18-put-21", "demo-jan18-put-22-adjusted",
    "demo-jan18-call-21", "demo-jan18-call-23", "demo-jan25-put-19", "demo-jan25-call-23",
  ])("lets users inspect %s but does not permit direct calculator handoff", (id) => {
    expect(resolveDemoContract(demo, demo.snapshotId, id)).not.toBeNull();
    expect(demoCalculatorPreset(demo, demo.snapshotId, id)).toBeNull();
  });

  it("keeps the snapshot and contract in shared paths but does not share the edited share count", () => {
    const { input, contract } = demoCalculatorPreset(demo, demo.snapshotId, call)!;
    expect(input).toMatchObject({ premiumPerShare: "0.95", days: "10", stockReferenceKind: "market-price", availableShares: "100" });
    const fragment = scenarioFragment(contract.right, { ...input, premiumPerShare: "1.01", availableShares: "12345" })!;
    const target = new URL(demoCalculatorPath(demo.snapshotId, contract.id) + fragment, "https://example.test");
    expect(target.pathname).toBe(`/options/demo/chain/${demo.snapshotId}/${call}`);
    expect(target.search).toBe("");
    expect(target.hash).not.toContain("12345");
    expect(readScenarioFragment("call", target.hash)).toMatchObject({
      premiumPerShare: "1.01", availableShares: "", stockReferenceKind: "market-price",
    });
    expect(demoCalculatorPreset(demo, demo.snapshotId, call)?.input.premiumPerShare).toBe("0.95");

    const back = new URL(demoContractReturnPath(demo.snapshotId, contract.id), target);
    expect(back.hash).toBe("#demo-contract-detail");
    expect(resolveDemoContract(demo, back.searchParams.get("snapshot"), back.searchParams.get("contract"))?.id).toBe(call);
  });
});
