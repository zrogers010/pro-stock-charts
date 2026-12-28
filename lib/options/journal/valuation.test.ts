import { describe, expect, it } from "vitest";
import { parseUsd } from "../money";
import { replayTradeJournal } from "./ledger";
import { valueTradeJournal } from "./valuation";

const usd = (value: string) => parseUsd(value)!;
const zero = BigInt(0);
const policy = { asOf: "2030-01-11T21:00:00Z", maxAgeSeconds: 86400 };
const journalId = "demo-journal";
const call = { symbol: "DEMO", expiry: "2030-01-25", strike: "22", right: "call", terms: "standard-us-equity-etf" };
const put = { ...call, expiry: "2030-01-18", strike: "20", right: "put" };
const event = (id: string, fields: Record<string, unknown>) => ({ v: 1, id, journalId, at: "2030-01-10T21:00:00Z", ...fields });
const buy = event("stock", { kind: "stock-buy", symbol: "DEMO", shares: 100, price: "20", fee: "1" });
const openCall = event("short-call", { kind: "short-open", contract: call, contracts: 1, premium: "0.60", fee: "1" });
const openPut = event("short-put", { kind: "short-open", contract: put, contracts: 2, premium: "0.40", fee: "1" });
const stockMark = { kind: "stock", symbol: "DEMO", at: policy.asOf, price: "19" };
const callMark = { kind: "option", contract: call, at: "2030-01-10T21:00:00Z", price: "0.25" };

function snapshot(...events: unknown[]) {
  const result = replayTradeJournal(journalId, events);
  if (!result.ok) throw new Error(`Unexpected journal error: ${result.reason}`);
  return result.value;
}

describe("manual trade journal valuation", () => {
  it("reconciles stock exposure, short call liability, and the total by both cash and P/L views", () => {
    const result = valueTradeJournal(snapshot(buy, openCall), [stockMark, callMark], policy);
    expect(result).toMatchObject({ ok: true, value: {
      complete: true, coverage: { priced: 2, missing: 0, stale: 0 }, cashFlow: -usd("1942"),
      realizedNet: zero, totalUnrealized: -usd("67"), totalProfitLoss: -usd("67"),
      symbols: [{ shares: BigInt(100), reservedShares: BigInt(100), freeShares: zero,
        stock: { cost: usd("2001"), marketValue: usd("1900"), unrealized: -usd("101") },
        options: [{ liability: usd("25"), unrealized: usd("34"), netCredit: usd("59") }] }],
    } });
    if (!result.ok) throw new Error("Expected priced snapshot");
    const { cashFlow, markedStockValue, markedOptionLiability, totalProfitLoss } = result.value;
    expect(cashFlow + markedStockValue - markedOptionLiability).toBe(totalProfitLoss);
  });

  it("does not turn a missing or stale option mark into a zero liability or a full-portfolio result", () => {
    const journal = snapshot(buy, openCall);
    const missing = valueTradeJournal(journal, [stockMark], policy);
    expect(missing).toMatchObject({ ok: true, value: {
      complete: false, coverage: { priced: 1, missing: 1, stale: 0 }, totalUnrealized: null, totalProfitLoss: null,
      pricedUnrealized: -usd("101"), symbols: [{ options: [{ mark: { state: "missing" }, liability: null, unrealized: null }] }],
    } });
    const stale = valueTradeJournal(journal, [stockMark, callMark], { ...policy, maxAgeSeconds: 86399 });
    expect(stale).toMatchObject({ ok: true, value: {
      complete: false, coverage: { priced: 1, missing: 0, stale: 1 }, totalProfitLoss: null,
      symbols: [{ options: [{ mark: { state: "stale", at: "2030-01-10T21:00:00.000Z" }, liability: null }] }],
    } });
    const observedZero = valueTradeJournal(journal, [stockMark, { ...callMark, price: "0" }], policy);
    expect(observedZero).toMatchObject({ ok: true, value: {
      complete: true, totalProfitLoss: -usd("42"),
      symbols: [{ options: [{ mark: { state: "priced", price: zero }, liability: zero }] }],
    } });
  });

  it("nets lots sharing one quote key and groups gross put obligations by expiry independently of marks", () => {
    const later = { ...put, strike: "21", expiry: "2030-01-25" };
    const otherStrike = { ...put, strike: "19" };
    const journal = snapshot(openPut,
      { ...openPut, id: "another-put", contracts: 1, premium: "0.25" },
      { ...openPut, id: "put-19", contract: otherStrike, contracts: 1 },
      { ...openPut, id: "later-put", contract: later, contracts: 1 });
    expect(valueTradeJournal(journal, [{ kind: "option", contract: { ...put, strike: "20.00" }, at: policy.asOf, price: "0.30" }], policy))
      .toMatchObject({ ok: true, value: {
        complete: false, coverage: { priced: 1, missing: 2, stale: 0 }, grossPutCollateral: usd("10000"),
        symbols: [{ stock: null, putCollateralByExpiry: [
          { expiry: "2030-01-18", grossCollateral: usd("7900") },
          { expiry: "2030-01-25", grossCollateral: usd("2100") },
        ], options: [
          { contracts: BigInt(1), mark: { state: "missing" } },
          { contracts: BigInt(3), netCredit: usd("103"), liability: usd("90"), unrealized: usd("13") },
          { contracts: BigInt(1), mark: { state: "missing" } },
        ] }],
      } });
  });

  it("rejects invalid policies, time travel, future marks, unsupported marks and ambiguous inputs", () => {
    const journal = snapshot(buy, openCall);
    expect(valueTradeJournal(journal, [], { ...policy, maxAgeSeconds: -1 }))
      .toEqual({ ok: false, reason: "invalid-policy", markIndex: null });
    expect(valueTradeJournal(journal, [], { ...policy, asOf: "2030-01-09T21:00:00Z" }))
      .toEqual({ ok: false, reason: "valuation-before-journal", markIndex: null });
    expect(valueTradeJournal(journal, [{ ...stockMark, at: "2030-01-12T21:00:00Z" }], policy))
      .toEqual({ ok: false, reason: "future-mark", markIndex: 0 });
    expect(valueTradeJournal(journal, [{ ...callMark, contract: { ...call, terms: "adjusted" } }], policy))
      .toEqual({ ok: false, reason: "invalid-mark", markIndex: 0 });
    expect(valueTradeJournal(journal, [stockMark, { ...stockMark, price: "20" }], policy))
      .toEqual({ ok: false, reason: "ambiguous-mark", markIndex: 1 });
    expect(valueTradeJournal(journal, [stockMark, { ...stockMark, price: "19.0000" }, callMark], policy))
      .toMatchObject({ ok: true, value: { coverage: { priced: 2 } } });
  });

  it("does not require prices for closed lots or return misleading nonzero empty totals", () => {
    const close = event("close", { kind: "short-close", positionId: "short-put", contracts: 2, premium: "0.30", fee: "1" });
    expect(valueTradeJournal(snapshot(openPut, close), [], policy)).toMatchObject({ ok: true, value: {
      complete: true, coverage: { priced: 0, missing: 0, stale: 0 }, symbols: [],
      totalUnrealized: zero, totalProfitLoss: usd("18"), realizedNet: usd("18"), grossPutCollateral: zero,
    } });
    expect(valueTradeJournal(snapshot(), [], policy)).toMatchObject({ ok: true, value: {
      complete: true, symbols: [], totalUnrealized: zero, totalProfitLoss: zero,
    } });
  });
});
