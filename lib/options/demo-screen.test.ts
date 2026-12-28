import { describe, expect, it } from "vitest";
import { getDemoOptionsChain } from "../providers/options-demo-provider";
import { demoScreenQuery, readDemoScreen, screenDemoChain } from "./demo-screen";
import { parseUsd } from "./money";

const demo = getDemoOptionsChain()!;
const ids = (result: ReturnType<typeof screenDemoChain>) => result.rows.map(({ contract }) => contract.id);

describe("synthetic research screener", () => {
  it("reconciles quality exclusions and the two fictional put payoffs", () => {
    const result = screenDemoChain(demo, readDemoScreen(demo, {}));
    expect(ids(result)).toEqual(["demo-jan18-put-20", "demo-jan25-put-20"]);
    expect(result.counts).toEqual({ considered: 6, quoteBlocked: 4, liquidityUnknown: 0, outsideFilters: 0, payoffUnavailable: 0 });
    expect(result.flags).toEqual({ unaligned: 1, "zero-bid": 1, crossed: 1, "unsupported-terms": 1 });
    expect(result.stressPrice).toBe(parseUsd("16.80"));
    expect(result.rows.map((row) => row.stressProfitLoss)).toEqual([-parseUsd("280")!, -parseUsd("255")!]);
  });

  it("honors expiration, quote spread and minimum observations at their boundaries", () => {
    const at = (params: Parameters<typeof readDemoScreen>[1]) => screenDemoChain(demo, readDemoScreen(demo, params));
    expect(ids(at({ minVolume: "12", minInterest: "42", maxSpread: "12" }))).toEqual(["demo-jan18-put-20"]);
    expect(ids(at({ minVolume: "13" }))).toEqual([]);
    expect(ids(at({ minInterest: "43" }))).toEqual([]);
    const calls = at({ right: "call", expiry: "2030-01-25", maxSpread: "10" });
    expect(ids(calls)).toEqual(["demo-jan25-call-22"]);
    expect(calls.rows[0].stressProfitLoss).toBe(-parseUsd("325")!);
    expect(calls.flags.wide).toBe(1);
    expect(ids(at({ right: "call", expiry: "2030-01-25", maxSpread: "9" }))).toEqual([]);
  });

  it("allows unknown observations with no filter and distinguishes unknown from zero when filtered", () => {
    const first = demo.contracts.find(({ id }) => id === "demo-jan18-put-20")!;
    const second = demo.contracts.find(({ id }) => id === "demo-jan25-put-20")!;
    const snapshot = { ...demo, contracts: [
      { ...first, quote: { ...first.quote, volume: null, openInterest: null } },
      { ...second, quote: { ...second.quote, volume: 0, openInterest: { count: 0, asOfDate: "2030-01-14" } } },
    ] };
    expect(screenDemoChain(snapshot, readDemoScreen(snapshot, {})).matched).toBe(2);
    for (const filter of [{ minVolume: "0" }, { minInterest: "0" }]) {
      const result = screenDemoChain(snapshot, readDemoScreen(snapshot, filter));
      expect(ids(result)).toEqual([second.id]);
      expect(result.counts.liquidityUnknown).toBe(1);
    }
  });

  it("fails closed on invalid or duplicate filters and serializes only approved fields", () => {
    const bad = readDemoScreen(demo, { right: ["put", "call"], expiry: "bad", maxSpread: "26", minVolume: "1e2", minInterest: "-1" });
    expect(Object.keys(bad.errors).sort()).toEqual(["expiry", "maxSpread", "minInterest", "minVolume", "right"]);
    expect(screenDemoChain(demo, bad).matched).toBe(0);
    expect(readDemoScreen(demo, { minVolume: "2\n" }).errors.minVolume).toBeDefined();
    const filters = readDemoScreen(demo, { right: "call", expiry: "2030-01-25", minVolume: "00", unrelated: "ignored" });
    expect(demoScreenQuery(filters, 2)).toBe("right=call&expiry=2030-01-25&minVolume=0&page=2");
  });

  it("paginates without increasing the result limit or skipping eligible contracts", () => {
    const contract = demo.contracts.find(({ id }) => id === "demo-jan18-put-20")!;
    const snapshot = { ...demo, contracts: Array.from({ length: 11 }, (_, i) => ({ ...contract, id: `demo-test-${i}`, strike: String(20 + i) })) };
    const first = screenDemoChain(snapshot, readDemoScreen(snapshot, {}));
    const last = screenDemoChain(snapshot, readDemoScreen(snapshot, { page: "99" }));
    expect(first.rows).toHaveLength(10);
    expect(last).toMatchObject({ page: 2, pages: 2, matched: 11 });
    expect(ids(last)).toEqual(["demo-test-10"]);
  });
});
