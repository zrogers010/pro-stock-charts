import { describe, expect, it } from "vitest";
import { sizeCollateral } from "./collateral";
import { parseUsd } from "./money";
import { collateralScenarios, rollScenarios } from "./planner-scenarios";
import { analyzeRoll } from "./roll";

const usd = (text: string) => text.startsWith("-") ? -parseUsd(text.slice(1))! : parseUsd(text)!;
const roll = rollScenarios.example("put");
const size = collateralScenarios.example("put");

describe("manual short-option rolls", () => {
  it("reconciles the brief fixture without treating the new credit as realized profit", () => {
    const result = analyzeRoll("put", roll);
    expect(result).toMatchObject({ ok: true, value: {
      kind: "modeled", originalCredit: usd("100"), closingDebit: usd("250"), openingCredit: usd("300"),
      grossRollCashFlow: usd("50"), netRollCashFlow: usd("50"), realizedOldProfitLoss: usd("-150"),
      netNewOpeningCredit: usd("300"), oldBacking: usd("2000"), newBacking: usd("2200"),
      oldDays: BigInt(14), newDays: BigInt(28), dayChange: BigInt(14),
      replacementBasis: { numerator: usd("1900"), denominator: BigInt(100) },
      newExpiration: { scenarios: expect.arrayContaining([expect.objectContaining({ price: usd("15"), profitLoss: usd("-400") })]) },
    } });
  });

  it("charges fees to the correct legs even on a net-debit roll and keeps fees exact", () => {
    expect(analyzeRoll("put", {
      ...roll, contracts: "2", originalFee: "0.001", closeFee: "1.25", newFee: "2.50",
      newAssignmentFee: "7", newPremium: "2", newDays: "7",
    })).toMatchObject({ ok: true, value: {
      grossRollCashFlow: usd("-100"), netRollCashFlow: usd("-103.75"),
      realizedOldProfitLoss: usd("-301.251"), netNewOpeningCredit: usd("397.50"),
      dayChange: BigInt(-7), newExpiration: {
        scenarios: expect.arrayContaining([expect.objectContaining({ price: usd("15"), profitLoss: usd("-1009.50") })]),
      },
    } });
  });

  it.each(["expired", "assigned", "made-up"])("rejects a non-open leg (%s)", (oldStatus) => {
    expect(analyzeRoll("put", { ...roll, oldStatus })).toMatchObject({ ok: false, errors: { oldStatus: expect.any(String) } });
  });

  it("supports changing strike on the same day but rejects closing and opening the same contract", () => {
    expect(analyzeRoll("put", { ...roll, oldDays: "0", newDays: "0" })).toMatchObject({ ok: true, value: { dayChange: BigInt(0) } });
    expect(analyzeRoll("put", { ...roll, newDays: "14", newStrike: "20.00" })).toMatchObject({ ok: false, errors: { newStrike: expect.any(String) } });
  });

  it("reports all applicable field errors", () => {
    expect(analyzeRoll("put", { ...roll, contracts: "1.5", oldStrike: "0", newDays: "3651", scenarioPrice: "-1" }))
      .toMatchObject({ ok: false, errors: Object.fromEntries(["contracts", "oldStrike", "newDays", "scenarioPrice"].map((key) => [key, expect.any(String)])) });
  });

  it("requires sufficient eligible shares for a call and uses only the replacement economics in its scenarios", () => {
    const call = rollScenarios.example("call");
    expect(analyzeRoll("call", { ...call, eligibleShares: "" })).toMatchObject({ ok: true, value: { kind: "unknown-coverage" } });
    expect(analyzeRoll("call", { ...call, eligibleShares: "99" })).toMatchObject({ ok: true, value: { kind: "insufficient-coverage" } });
    const result = analyzeRoll("call", call);
    if (!result.ok || result.value.kind !== "modeled") throw new Error("Expected covered roll");
    expect(result.value).toMatchObject({ shares: BigInt(100), newBacking: usd("5000") });
    expect(result.value.newExpiration.scenarios[0]).toMatchObject({ price: usd("60"), profitLoss: usd("1000") });
  });
});

describe("collateral sizing", () => {
  it("keeps gross reserve and fee estimates separate, never nets premium, and floors capacity", () => {
    expect(sizeCollateral("put", size)).toMatchObject({ ok: true, value: {
      grossBacking: usd("4000"), entryFees: usd("2"), grossPremium: usd("80"),
      requiredShares: BigInt(200), capacity: { maxContracts: BigInt(2), remaining: usd("498") },
      expiration: expect.anything(),
    } });
    const edge = { ...size, cash: "4001.9999", premium: "15" };
    expect(sizeCollateral("put", edge)).toMatchObject({ ok: true, value: {
      grossBacking: usd("4000"), capacity: { maxContracts: BigInt(1), remaining: usd("-0.0001") },
      expiration: null,
    } });
    expect(sizeCollateral("put", { ...edge, cash: "4002" })).toMatchObject({ ok: true, value: {
      capacity: { maxContracts: BigInt(2), remaining: BigInt(0) },
    } });
  });

  it("distinguishes missing capacity from zero capacity and allows omitting premium", () => {
    expect(sizeCollateral("put", { ...size, cash: "", premium: "" })).toMatchObject({ ok: true, value: {
      capacity: null, grossPremium: null, expiration: null,
    } });
    expect(sizeCollateral("put", { ...size, cash: "0" })).toMatchObject({ ok: true, value: {
      capacity: { maxContracts: BigInt(0), remaining: usd("-4002") }, expiration: null,
    } });
  });

  it("floors calls by eligible shares and reports shortfalls without showing uncovered payoff", () => {
    const call = collateralScenarios.example("call");
    expect(sizeCollateral("call", call)).toMatchObject({ ok: true, value: {
      requiredShares: BigInt(200), grossBacking: usd("10000"),
      capacity: { maxContracts: BigInt(2), remaining: BigInt(50) },
    } });
    expect(sizeCollateral("call", { ...call, eligibleShares: "199" })).toMatchObject({ ok: true, value: {
      capacity: { maxContracts: BigInt(1), remaining: BigInt(-1) }, expiration: null,
    } });
  });

  it("rejects zero strike, negative money, excessive contracts and fractional holdings", () => {
    expect(sizeCollateral("put", { ...size, strike: "0", cash: "-1", contracts: "10001" }))
      .toMatchObject({ ok: false, errors: { strike: expect.any(String), cash: expect.any(String), contracts: expect.any(String) } });
    expect(sizeCollateral("call", { ...collateralScenarios.example("call"), eligibleShares: "100.1" }))
      .toMatchObject({ ok: false, errors: { eligibleShares: expect.any(String) } });
  });
});

describe("planner links", () => {
  it("round-trips strategy and inputs but excludes budgets and eligible shares", () => {
    const callLink = rollScenarios.fragment({ strategy: "call", input: { ...rollScenarios.example("call"), eligibleShares: "1234" } })!;
    expect(callLink).not.toContain("1234");
    expect(rollScenarios.read(callLink)).toMatchObject({ strategy: "call", input: { eligibleShares: "", newStrike: "57" } });
    const sizeLink = collateralScenarios.fragment({ strategy: "put", input: { ...size, cash: "98765.4321" } })!;
    expect(sizeLink).not.toContain("98765");
    expect(collateralScenarios.read(sizeLink)).toMatchObject({ strategy: "put", input: { cash: "", strike: "20" } });
  });

  it("rejects cross-tool, unsupported, duplicate, private, missing and malformed inputs", () => {
    const link = collateralScenarios.fragment({ strategy: "put", input: size })!;
    expect(rollScenarios.read(link)).toBeNull();
    for (const bad of [link.replace("v=1", "v=2"), `${link}&strike=22`, `${link}&cash=5000`,
      link.replace("&strike=20", ""), link.replace("strike=20", "strike=no")]) {
      expect(collateralScenarios.read(bad)).toBeNull();
    }
  });
});
