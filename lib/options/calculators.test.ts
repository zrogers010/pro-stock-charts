import { describe, expect, it } from "vitest";
import { analyzeCashSecuredPut, analyzeCoveredCall, type CashSecuredPutInput, type CoveredCallInput } from "./calculators";
import { parseUsd } from "./money";

const put: CashSecuredPutInput = {
  strike: "20", premiumPerShare: "0.40", contracts: 1,
  entryFee: "0", assignmentFee: "0", underlyingReference: "21",
};
const call: CoveredCallInput = {
  strike: "55", premiumPerShare: "1.20", contracts: 1,
  entryFee: "0", assignmentFee: "0",
  stockReference: "50", stockReferenceKind: "cost-basis", availableShares: 100,
};

function success<T>(result: { ok: true; value: T } | { ok: false; issues: unknown }): T {
  if (!result.ok) throw new Error(`Unexpected validation failure: ${JSON.stringify(result.issues)}`);
  return result.value;
}

function modeledCall(input: CoveredCallInput, scenarios?: readonly string[]) {
  const result = analyzeCoveredCall(input, scenarios);
  if (!result.ok) throw new Error(`Unexpected validation failure: ${JSON.stringify(result.issues)}`);
  return result.value;
}

function covered(input: CoveredCallInput, scenarios?: readonly string[]) {
  const value = modeledCall(input, scenarios);
  if (value.coverage !== "confirmed-in-model") throw new Error("Expected covered fixture");
  return value;
}

const usd = (wholeDollars: number) => BigInt(wholeDollars) * BigInt(10_000);

describe("USD input precision", () => {
  it.each([
    ["0", 0], ["0.0001", 1], [".40", 4000], ["1.2345", 12345],
    ["999999999.9999", 9_999_999_999_999],
  ])("parses %s exactly", (input, ticks) => expect(parseUsd(input)).toBe(BigInt(ticks)));

  it.each(["", " ", "1\n", " 1", "-0", "-1", "+1", ".", "1.", "1e2", "0x10", "0.00001", "1,000", "NaN", "Infinity", "1000000000"])(
    "rejects %j without coercing to zero", (input) => expect(parseUsd(input)).toBeNull(),
  );
});

describe("cash-secured put", () => {
  it("matches the brief's golden fixture, including the strike and zero", () => {
    const result = success(analyzeCashSecuredPut(put, ["25", "20", "15", "0"]));
    expect(result.grossCollateral).toBe(usd(2000));
    expect(result.assignmentShares).toBe(100);
    expect(result.grossPremium).toBe(usd(40));
    expect(result.netEntryPremium).toBe(usd(40));
    expect(result.grossPremiumToCollateral).toEqual({ numerator: BigInt(4_000), denominator: BigInt(200_000) });
    expect(result.breakevenBuffer).toEqual({ numerator: BigInt(1_400_000), denominator: BigInt(21_000_000) });
    expect(result.breakevens).toEqual([{ kind: "point", price: { numerator: usd(1960), denominator: BigInt(100) } }]);
    expect(result.maximumExpirationProfitLoss).toBe(usd(40));
    expect(result.minimumExpirationProfitLoss).toBe(usd(-1960));
    expect(result.profitLossAtZero).toBe(usd(-1960));
    expect(result.scenarios.map((scenario) => scenario.profitLoss)).toEqual([40, 40, -460, -1960].map(usd));
    expect(result.scenarios.map((scenario) => scenario.modeledAssignment)).toEqual([false, false, true, true]);
  });

  it("keeps collateral gross and an unrounded breakeven with multiple contracts and fees", () => {
    const result = success(analyzeCashSecuredPut({
      ...put, contracts: 3, entryFee: "1.25", assignmentFee: "0.75",
    }, ["19.60", "20"]));
    expect(result.grossCollateral).toBe(usd(6000));
    expect(result.grossPremium).toBe(usd(120));
    expect(result.netEntryPremium).toBe(BigInt(1_187_500));
    expect(result.breakevens).toEqual([{ kind: "point", price: { numerator: BigInt(58_820_000), denominator: BigInt(300) } }]);
    expect(result.scenarios.map((scenario) => scenario.profitLoss)).toEqual([usd(-2), BigInt(1_187_500)]);
    expect(result.scenarios.map((scenario) => scenario.totalFees)).toEqual([usd(2), BigInt(12_500)]);
  });

  it("distinguishes no breakeven, a zero-P/L range, and a point at zero", () => {
    const noRoot = success(analyzeCashSecuredPut({ ...put, assignmentFee: "41" }));
    expect(noRoot.breakevens).toEqual([]);
    expect(noRoot.breakevenBuffer).toBeNull();
    const flat = success(analyzeCashSecuredPut({ ...put, entryFee: "40" }));
    expect(flat.breakevens).toEqual([{ kind: "upper-range", from: usd(20), includesFrom: true }]);
    const zero = success(analyzeCashSecuredPut({ ...put, premiumPerShare: "20" }));
    expect(zero.breakevens).toEqual([{ kind: "point", price: { numerator: usd(0), denominator: BigInt(100) } }]);
    const positiveAtZero = success(analyzeCashSecuredPut({ ...put, strike: "0.0001", premiumPerShare: "0.0002" }));
    expect(positiveAtZero.profitLossAtZero).toBe(BigInt(100));
    expect(positiveAtZero.breakevens).toEqual([]);
  });
});

describe("covered call", () => {
  it("matches the brief's golden fixture and includes stock-only comparisons", () => {
    const result = covered(call, ["40", "55", "60", "0"]);
    expect(result.coveredShares).toBe(100);
    expect(result.stockReferenceKind).toBe("cost-basis");
    expect(result.stockReferenceExposure).toBe(usd(5000));
    expect(result.grossAssignmentProceeds).toBe(usd(5500));
    expect(result.grossPremium).toBe(usd(120));
    expect(result.grossPremiumToStockReference).toEqual({ numerator: BigInt(12_000), denominator: BigInt(500_000) });
    expect(result.breakevens).toEqual([{ kind: "point", price: { numerator: usd(4880), denominator: BigInt(100) } }]);
    expect(result.maximumExpirationProfitLoss).toBe(usd(620));
    expect(result.minimumExpirationProfitLoss).toBe(usd(-4880));
    expect(result.profitLossAtZero).toBe(usd(-4880));
    expect(result.scenarios.map((scenario) => scenario.profitLoss)).toEqual([-880, 620, 620, -4880].map(usd));
    expect(result.scenarios.map((scenario) => scenario.stockOnlyProfitLoss)).toEqual([-1000, 500, 1000, -5000].map(usd));
  });

  it.each([[199, "insufficient"], [null, "unknown"]] as const)(
    "does not compute a covered position with %s available shares", (availableShares, coverage) => {
      expect(modeledCall({ ...call, contracts: 2, availableShares }, ["0"]))
        .toEqual({ coverage, requiredShares: 200 });
    },
  );

  it("applies assignment fees only above strike and can have two distinct breakeven regions", () => {
    const result = covered({ ...call, stockReferenceKind: "market-price", entryFee: "2", assignmentFee: "618" }, ["55", "55.0001", "70"]);
    expect(result.stockReferenceKind).toBe("market-price");
    expect(result.netEntryPremium).toBe(usd(118));
    expect(result.breakevens).toEqual([
      { kind: "point", price: { numerator: usd(4882), denominator: BigInt(100) } },
      { kind: "upper-range", from: usd(55), includesFrom: false },
    ]);
    expect(result.scenarios.map((scenario) => scenario.profitLoss)).toEqual([618, 0, 0].map(usd));
    expect(result.scenarios.map((scenario) => scenario.totalFees)).toEqual([2, 620, 620].map(usd));
    expect(result.scenarios.map((scenario) => scenario.modeledAssignment)).toEqual([false, true, true]);
  });

  it("preserves losses when the position never breaks even", () => {
    const result = covered({ ...call, stockReference: "65" });
    expect(result.breakevens).toEqual([]);
    expect(result.maximumExpirationProfitLoss).toBe(usd(-880));
  });

  it("reports a worst modeled outcome other than zero if assignment fees exceed the strike proceeds", () => {
    const result = covered({ ...call, assignmentFee: "6000" });
    expect(result.minimumExpirationProfitLoss).toBe(usd(-5380));
    expect(result.profitLossAtZero).toBe(usd(-4880));
  });
});

describe("bounds and invariants", () => {
  it("rejects invalid prices, denominators, and quantities with field errors", () => {
    expect(analyzeCashSecuredPut({
      ...put, strike: "0", premiumPerShare: "", contracts: 1.1, underlyingReference: "0",
      entryFee: "-1", assignmentFee: "1e2",
    }, ["0", "-1"])).toEqual({
      ok: false,
      issues: [
        { field: "strike", code: "must_be_positive" },
        { field: "premiumPerShare", code: "invalid_decimal" },
        { field: "entryFee", code: "invalid_decimal" },
        { field: "assignmentFee", code: "invalid_decimal" },
        { field: "contracts", code: "invalid_quantity" },
        { field: "scenarioPrices.1", code: "invalid_decimal" },
        { field: "underlyingReference", code: "must_be_positive" },
      ],
    });
    expect(analyzeCoveredCall({ ...call, stockReference: "0", availableShares: -1 })).toEqual({
      ok: false,
      issues: [{ field: "stockReference", code: "must_be_positive" }, { field: "availableShares", code: "invalid_quantity" }],
    });
  });

  it.each([NaN, Infinity, -1, 0, 10_001])("rejects contract count %s", (contracts) => {
    expect(analyzeCashSecuredPut({ ...put, contracts })).toEqual({
      ok: false, issues: [{ field: "contracts", code: "invalid_quantity" }],
    });
  });

  it("bounds scenario count and keeps large valid money products exact", () => {
    const input = { ...put, strike: "999999999.9999", contracts: 10_000 };
    expect(analyzeCashSecuredPut(input, Array.from({ length: 257 }, () => "0"))).toEqual({
      ok: false, issues: [{ field: "scenarioPrices", code: "too_many_scenarios" }],
    });
    expect(success(analyzeCashSecuredPut(input)).grossCollateral).toBe(BigInt("9999999999999000000"));
  });

  it("keeps put payoff monotone and preserves per-position scaling for both strategies", () => {
    const spots = ["0", "10", "19.9999", "20", "20.0001", "55", "55.0001", "90"];
    const putScenarios = (contracts: number) => success(analyzeCashSecuredPut({ ...put, contracts }, spots)).scenarios;
    const callScenarios = (contracts: number) => covered({ ...call, contracts, availableShares: 100 * contracts }, spots).scenarios;
    const singlePut = putScenarios(1);
    singlePut.slice(1).forEach(({ profitLoss }, i) => expect(profitLoss >= singlePut[i].profitLoss).toBe(true));
    for (const scenarios of [putScenarios, callScenarios]) {
      expect(scenarios(4).map(({ profitLoss }) => profitLoss)).toEqual(
        scenarios(1).map(({ profitLoss }) => profitLoss * BigInt(4)),
      );
    }
    const [atStrike, ...aboveStrike] = callScenarios(1).slice(5);
    aboveStrike.forEach(({ profitLoss }) => expect(profitLoss).toBe(atStrike.profitLoss));
  });
});
