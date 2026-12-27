import { describe, expect, it } from "vitest";
import { demoChainFixture, getDemoOptionsChain } from "../providers/options-demo-provider";
import { assessDemoQuote, normalizeDemoChain, type ChainContract } from "./chain";
import { analyzeDemoContract } from "./demo-payoff";
import { parseUsd } from "./money";

const demo = getDemoOptionsChain()!;
const fixtureRows = demoChainFixture.contracts;
const contract = (id: string) => demo.contracts.find((row) => row.id === `demo-${id}`)!;
const sample = contract("jan18-put-20");

describe("synthetic option chain normalization", () => {
  it("normalizes the complete fixture into deterministic expiry and numeric strike order", () => {
    expect(demo).toMatchObject({ schemaVersion: 1, dataStatus: "demo", source: "synthetic-fixture", rejectedRows: 0 });
    expect(demo.contracts.map(({ id }) => id)).toEqual([
      "demo-jan18-put-19", "demo-jan18-put-20", "demo-jan18-call-21", "demo-jan18-put-21", "demo-jan18-call-22",
      "demo-jan18-put-22-adjusted", "demo-jan18-call-23", "demo-jan25-put-19", "demo-jan25-put-20",
      "demo-jan25-call-22", "demo-jan25-call-23",
    ]);
    expect(JSON.parse(JSON.stringify(demo))).toEqual(demo);
  });

  it.each([
    { dataStatus: "realtime" }, { source: "vendor" }, { currency: "EUR" }, { schemaVersion: 2 },
    { asOf: "2030-02-31T15:00:00Z" }, { asOf: "2030-01-15T24:00:00Z" },
    { asOf: "2030-01-15T10:00:00-05:00" }, { sessionDate: "2030-01-14" },
    { underlying: { ...demoChainFixture.underlying, symbol: "AAPL" } },
    { contracts: Array(81).fill(fixtureRows[0]) },
  ])("rejects a snapshot with unsupported or invalid envelope %j", (override) => {
    expect(normalizeDemoChain({ ...demoChainFixture, ...override })).toBeNull();
  });

  it("does not collapse zero, missing, and malformed fields into the same valid price", () => {
    expect(contract("jan18-put-19").quote).toMatchObject({
      bid: "0", volume: 0, openInterest: { count: 0, asOfDate: "2030-01-14" },
    });
    expect(contract("jan18-call-23").quote).toMatchObject({ ask: null, volume: null, openInterest: null });
    const raw = fixtureRows[0];
    const normalized = normalizeDemoChain({ ...demoChainFixture, contracts: [{
      ...raw, quote: { ...raw.quote, bid: "NaN", ask: "-0.10", openInterestDate: "2030-01-16", volume: 1.1 },
    }] });
    expect(normalized?.contracts[0].quote).toMatchObject({ bid: null, ask: null, openInterest: null, volume: null });
  });

  it("rejects ambiguous duplicate identities, bad dates, strikes and foreign instrument rows", () => {
    const raw = fixtureRows[0];
    const normalized = normalizeDemoChain({ ...demoChainFixture, contracts: [
      raw, { ...raw, strike: "25" }, { ...fixtureRows[1], strike: "22.0000", id: "demo-same-terms" }, fixtureRows[1],
      { ...raw, id: "demo-old", expiry: "2030-01-14" }, { ...raw, id: "demo-invalid-date", expiry: "2030-02-30" },
      { ...raw, id: "demo-zero-strike", strike: "0" }, { ...raw, id: "demo-other", underlyingSymbol: "AAPL" },
      fixtureRows[2],
    ] });
    expect(normalized?.contracts).toEqual([contract("jan18-put-19")]);
    expect(normalized?.rejectedRows).toBe(8);
  });
});

describe("quote eligibility and synthetic payoff", () => {
  it.each([
    ["jan18-put-19", ["zero-bid"]],
    ["jan18-put-21", ["crossed"]],
    ["jan18-call-21", ["option-stale", "unaligned"]],
    ["jan18-call-23", ["missing-side"]],
    ["jan18-put-22-adjusted", ["unsupported-terms"]],
    ["jan25-call-23", ["wide"]],
    ["jan25-put-19", ["unaligned"]],
  ])("labels unusable data for %s and withholds analysis", (id, flags) => {
    const row = contract(id);
    expect(assessDemoQuote(demo, row)).toMatchObject({ flags, illustrativeBid: null });
    expect(analyzeDemoContract(demo, row.id)).toBeNull();
  });

  it("reconciles the synthetic bid with the same $2,000 collateral and $19.60 breakeven as the manual put", () => {
    expect(assessDemoQuote(demo, sample)).toMatchObject({
      flags: [], illustrativeBid: "0.40", spread: parseUsd("0.05"),
      spreadRatio: { numerator: BigInt(1000), denominator: BigInt(8500) },
    });
    expect(analyzeDemoContract(demo, sample.id)).toMatchObject({
      right: "put", bid: "0.40", data: {
        grossCollateral: parseUsd("2000"), grossPremium: parseUsd("40"),
        breakevens: [{ kind: "point", price: { numerator: parseUsd("1960"), denominator: BigInt(100) } }],
      },
    });
    expect(analyzeDemoContract(demo, "unknown")).toBeNull();
    expect(analyzeDemoContract(demo, contract("jan18-call-22").id)).toMatchObject({
      right: "call", bid: "0.60", data: { coveredShares: 100, stockReferenceExposure: parseUsd("2100") },
    });
  });

  it("rejects future or absent times and stale or missing underlying prices", () => {
    const future: ChainContract = { ...sample, quote: { ...sample.quote, observedAt: "2030-01-15T15:00:01Z" } };
    expect(assessDemoQuote(demo, future)).toMatchObject({ flags: ["option-time-unusable"], illustrativeBid: null });
    expect(assessDemoQuote(demo, { ...sample, quote: { ...sample.quote, observedAt: null } }).flags).toEqual(["option-time-unusable"]);
    expect(assessDemoQuote({ ...demo, underlying: { ...demo.underlying, price: null } }, sample).flags).toEqual(["underlying-unusable"]);
    expect(assessDemoQuote({
      ...demo, underlying: { ...demo.underlying, observedAt: "2030-01-15T14:58:00Z" },
    }, sample).flags).toEqual(["underlying-stale", "unaligned"]);
  });

  it("uses explicit inclusive age, alignment, and relative spread boundaries", () => {
    const snapshot = { ...demo, underlying: { ...demo.underlying, observedAt: "2030-01-15T14:59:30Z" } };
    const row: ChainContract = {
      ...sample, quote: { ...sample.quote, observedAt: "2030-01-15T14:59:00Z", bid: "7", ask: "9" },
    };
    expect(assessDemoQuote(snapshot, row)).toMatchObject({ flags: [], illustrativeBid: "7" });
    expect(assessDemoQuote(snapshot, {
      ...row, quote: { ...row.quote, observedAt: "2030-01-15T14:58:59Z", ask: "9.0001" },
    }).flags).toEqual(["option-stale", "unaligned", "wide"]);
  });
});
