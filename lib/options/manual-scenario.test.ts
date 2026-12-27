import { describe, expect, it } from "vitest";
import {
  calculateScenario, exampleScenario, readScenarioFragment, scenarioFragment,
} from "./manual-scenario";
import { parseUsd } from "./money";
import { formatRatio, formatUsd, scenarioGrid } from "./presentation";

describe("manual calculator inputs", () => {
  it("uses the supplied scenario price without rounding to cents", () => {
    const calculation = calculateScenario("put", { ...exampleScenario("put"), scenarioPrice: "19.9999" });
    if (calculation.strategy !== "put" || !calculation.result.ok) throw new Error("Expected a valid put");
    const { result } = calculation;
    const { scenarios } = result.value;
    expect(scenarios[0].price).toBe(parseUsd("19.9999"));
    expect(scenarios[0].modeledAssignment).toBe(true);
    expect(result.value.strikePayoff).toEqual({ price: parseUsd("20"), at: parseUsd("40"), below: parseUsd("40"), above: parseUsd("40") });
  });

  it("has two exact one-sided strike values for a fee jump in either strategy", () => {
    const put = calculateScenario("put", { ...exampleScenario("put"), assignmentFee: "3.25" });
    const call = calculateScenario("call", { ...exampleScenario("call"), assignmentFee: "3.25" });
    if (put.strategy !== "put" || call.strategy !== "call" || !put.result.ok ||
        !call.result.ok || call.result.value.coverage !== "confirmed-in-model") {
      throw new Error("Expected valid and covered scenarios");
    }
    expect(put.result.value.strikePayoff).toEqual({
      price: parseUsd("20"), below: parseUsd("36.75"), at: parseUsd("40"), above: parseUsd("40"),
    });
    expect(call.result.value.strikePayoff).toEqual({
      price: parseUsd("55"), below: parseUsd("620"), at: parseUsd("620"), above: parseUsd("616.75"),
    });
  });

  it.each(["", " 1", "1.5", "1e2", "+2", "1\n"])("blocks invalid integer contracts %j", (contracts) => {
    expect(calculateScenario("put", { ...exampleScenario("put"), contracts }).result.ok).toBe(false);
  });

  it("treats a blank horizon as optional and excludes the horizon from P/L", () => {
    const put = exampleScenario("put");
    const base = calculateScenario("put", put);
    expect(calculateScenario("put", { ...put, days: "" })).toEqual(base);
    expect(calculateScenario("put", { ...put, days: "0" })).toEqual(base);
    expect(calculateScenario("put", { ...put, days: "3651" }).horizonError).toBe(true);
  });

  it("includes the exact strike and zero, and filters derived scenarios outside the model's price bounds", () => {
    const grid = scenarioGrid("0.0001", "999999999.9999", "0.0002");
    expect(grid.slice(0, 3)).toEqual(["0.0002", "0.0001", "0"]);
    expect(grid.every((value) => parseUsd(value) !== null)).toBe(true);
  });
});

describe("shareable scenarios", () => {
  it("round-trips model inputs without the visitor's eligible share count", () => {
    const call = { ...exampleScenario("call"), availableShares: "123456", stockReferenceKind: "market-price" as const };
    const fragment = scenarioFragment("call", call);
    if (!fragment) throw new Error("Expected a share link");
    expect(fragment).not.toContain("123456");
    expect(fragment).not.toContain("availableShares");
    const restored = readScenarioFragment("call", fragment);
    expect(restored).toEqual({ ...call, availableShares: "" });
    if (!restored) throw new Error("Expected restored inputs");
    expect(calculateScenario("call", restored).result).toEqual({
      ok: true, value: { coverage: "unknown", requiredShares: 100 },
    });
  });

  it("rejects foreign strategies, invalid values, unknown keys, and duplicate keys", () => {
    const fragment = scenarioFragment("put", exampleScenario("put"));
    if (!fragment) throw new Error("Expected a share link");
    expect(readScenarioFragment("put", fragment)).toMatchObject({ strike: "20", scenarioPrice: "15" });
    expect(readScenarioFragment("call", fragment)).toBeNull();
    expect(readScenarioFragment("put", fragment.replace("strike=20", "strike=-1"))).toBeNull();
    expect(readScenarioFragment("put", `${fragment}&availableShares=100`)).toBeNull();
    expect(readScenarioFragment("put", `${fragment}&strike=22`)).toBeNull();
    expect(scenarioFragment("put", { ...exampleScenario("put"), contracts: "" })).toBeNull();
  });
});

describe("display precision", () => {
  it("preserves signs and the smallest supported tick, even above safe integer precision", () => {
    expect(formatUsd(BigInt(-1))).toBe("−$0.0001");
    expect(formatUsd(BigInt(1), true)).toBe("+$0.0001");
    expect(formatUsd(BigInt("9999999999999000000"))).toBe("$999,999,999,999,900.00");
    expect(formatUsd(BigInt(58_820_000), false, BigInt(300))).toBe("≈$19.6067");
  });

  it("formats gross ratios without silently rounding away fractional digits", () => {
    expect(formatRatio({ numerator: BigInt(4), denominator: BigInt(200) })).toBe("2%");
    expect(formatRatio({ numerator: BigInt(-1), denominator: BigInt(3) })).toBe("≈−33.3333%");
  });
});
