import { describe, expect, it } from "vitest";
import { getDemoOptionsChain } from "../providers/options-demo-provider";
import { compareDemoExpirations } from "./demo-compare";
import { parseUsd } from "./money";

const demo = getDemoOptionsChain()!;
const puts = ["demo-jan18-put-20", "demo-jan25-put-20"] as const;
const calls = ["demo-jan18-call-22", "demo-jan25-call-22"] as const;

describe("synthetic expiration comparison", () => {
  it("orders the same-strike puts by expiry and models both at $18 independently", () => {
    const result = compareDemoExpirations(demo, [puts[1], puts[0]], "18");
    expect(result).toMatchObject({
      ok: true,
      outcomes: [
        { contract: { id: puts[0], expiry: "2030-01-18" }, data: { grossPremium: parseUsd("40"), grossCollateral: parseUsd("2000") },
          scenario: { price: parseUsd("18"), profitLoss: -parseUsd("160")!, modeledAssignment: true } },
        { contract: { id: puts[1], expiry: "2030-01-25" }, data: { grossPremium: parseUsd("65"), grossCollateral: parseUsd("2000") },
          scenario: { price: parseUsd("18"), profitLoss: -parseUsd("135")!, modeledAssignment: true } },
      ],
    });
  });

  it("includes the covered stock leg and caps upside at the strike", () => {
    expect(compareDemoExpirations(demo, calls, "23")).toMatchObject({
      ok: true,
      outcomes: [
        { right: "call", data: { coveredShares: 100 }, scenario: { profitLoss: parseUsd("160"), modeledAssignment: true } },
        { right: "call", data: { coveredShares: 100 }, scenario: { profitLoss: parseUsd("195"), modeledAssignment: true } },
      ],
    });
  });

  it("supports zero and fractional stock prices without rounding the modeled outcome", () => {
    expect(compareDemoExpirations(demo, puts, "0")).toMatchObject({
      ok: true,
      outcomes: [
        { scenario: { profitLoss: -parseUsd("1960")! } },
        { scenario: { profitLoss: -parseUsd("1935")! } },
      ],
    });
    expect(compareDemoExpirations(demo, puts, "19.9999")).toMatchObject({
      ok: true,
      outcomes: [
        { scenario: { profitLoss: parseUsd("39.99"), modeledAssignment: true } },
        { scenario: { profitLoss: parseUsd("64.99"), modeledAssignment: true } },
      ],
    });
  });

  it.each(["", "-1", "Infinity", "20.00001", "1000000000"])("rejects invalid price %j", (price) => {
    expect(compareDemoExpirations(demo, puts, price)).toEqual({ ok: false, reason: "invalid-price" });
  });

  it.each([
    [puts[0], puts[0]],
    [puts[0], calls[1]],
    [puts[0], "AAPL"],
    [puts[0], "demo-jan25-put-19"],
    [puts[1], "demo-jan18-put-21"],
  ] as const)("rejects an unavailable or incompatible pair: %s and %s", (first, second) => {
    expect(compareDemoExpirations(demo, [first, second], "18")).toEqual({ ok: false, reason: "unavailable-pair" });
  });

  it("rejects two otherwise-eligible contracts at different strikes", () => {
    const snapshot = {
      ...demo,
      contracts: demo.contracts.map((contract) => contract.id === puts[1] ? { ...contract, strike: "21" } : contract),
    };
    expect(compareDemoExpirations(snapshot, puts, "18")).toEqual({ ok: false, reason: "unavailable-pair" });
  });
});
