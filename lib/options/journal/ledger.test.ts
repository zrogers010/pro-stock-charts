import { describe, expect, it } from "vitest";
import { parseUsd } from "../money";
import { replayTradeJournal } from "./ledger";

const scope = "demo-journal";
const usd = (value: string) => parseUsd(value)!;
const qty = BigInt;
const zero = qty(0);
const put = { symbol: "DEMO", expiry: "2030-01-18", right: "put", strike: "20", terms: "standard-us-equity-etf" };
const call = { ...put, right: "call", strike: "22", expiry: "2030-01-25" };
const event = (id: string, day: number, fields: Record<string, unknown>) => ({
  v: 1, id, journalId: scope, at: `2030-01-${String(day).padStart(2, "0")}T21:00:00Z`, ...fields,
});
const openPut = event("put-1", 10, { kind: "short-open", contract: put, contracts: 1, premium: "0.40", fee: "1" });
const buyStock = event("buy-1", 9, { kind: "stock-buy", symbol: "DEMO", shares: 150, price: "20", fee: "1" });
const openCall = event("call-1", 18, { kind: "short-open", contract: call, contracts: 1, premium: "0.60", fee: "1" });
const assignPut = event("put-assigned", 18, { kind: "short-assign", positionId: "put-1", contracts: 1, fee: "5" });
const replay = (...events: unknown[]) => replayTradeJournal(scope, events);

function ledger(...events: unknown[]) {
  const result = replay(...events);
  if (!result.ok) throw new Error(`Unexpected ${result.reason} at index ${result.eventIndex}`);
  return result.value;
}

describe("trade journal replay", () => {
  it("reconciles an assigned put, covered call and called-away shares without counting option premium twice", () => {
    const assigned = ledger(openPut, assignPut);
    expect(assigned.symbols[0]).toMatchObject({
      shares: qty(100), grossPutCollateral: zero, cashFlow: -usd("1966"), realizedOptions: usd("39"),
      stockLots: [{ id: "put-assigned", shares: qty(100), cost: usd("2005") }], shortLots: [],
    });
    const result = ledger(openPut, assignPut, openCall,
      event("call-assigned", 25, { kind: "short-assign", positionId: "call-1", contracts: 1, fee: "5" }));
    expect(result.symbols[0]).toMatchObject({ shares: zero, coveredShares: zero, stockLots: [], shortLots: [] });
    expect(result.totals).toMatchObject({
      cashFlow: usd("288"), realizedOptions: usd("98"), realizedStock: usd("190"), fees: usd("12"), realizedNet: usd("288"),
    });
  });

  it("partially closes a short lot and allocates every opening fee tick exactly once", () => {
    const open = { ...openPut, contracts: 3, fee: "0.0002" };
    const close = event("close", 12, { kind: "short-close", positionId: "put-1", contracts: 1, premium: "0.20", fee: "0" });
    const partial = ledger(open, close);
    expect(partial.symbols[0]).toMatchObject({
      grossPutCollateral: usd("4000"), realizedOptions: usd("20"),
      shortLots: [{ contracts: qty(2), remainingNetCredit: usd("79.9998") }],
    });
    const expired = ledger(open, close,
      event("expire", 18, { kind: "short-expire", positionId: "put-1", contracts: 2, fee: "0" }));
    expect(expired.symbols[0]).toMatchObject({ grossPutCollateral: zero, shortLots: [] });
    expect(expired.totals).toMatchObject({ realizedOptions: usd("99.9998"), cashFlow: usd("99.9998"), fees: usd("0.0002") });
  });

  it("uses FIFO stock acquisition cost and reconciles fractional purchase fees after a partial sale", () => {
    const first = { ...buyStock, shares: 3, price: "10", fee: "0.0002" };
    const second = event("buy-2", 10, { kind: "stock-buy", symbol: "DEMO", shares: 2, price: "11", fee: "0" });
    const sell = event("sell", 11, { kind: "stock-sell", symbol: "DEMO", shares: 4, price: "12", fee: "1" });
    const result = ledger(first, second, sell);
    expect(result.symbols[0]).toMatchObject({
      shares: qty(1), realizedStock: usd("5.9998"),
      stockLots: [{ id: "buy-2", shares: qty(1), cost: usd("11") }],
    });
    expect(result.totals).toMatchObject({ cashFlow: -usd("5.0002"), fees: usd("1.0002") });
  });

  it("tracks a roll atomically, treats the new opening credit as open, and carries its new collateral", () => {
    const roll = event("rolled-1", 18, {
      kind: "short-roll", positionId: "put-1", contracts: 1, closingPremium: "2.50", closingFee: "2",
      replacement: { ...put, expiry: "2030-01-25", strike: "22" }, openingPremium: "3.00", openingFee: "3",
    });
    const result = ledger(openPut, roll);
    expect(result.totals).toMatchObject({ cashFlow: usd("84"), realizedOptions: -usd("213"), grossPutCollateral: usd("2200") });
    expect(result.symbols[0].shortLots).toMatchObject([{ id: "rolled-1", contracts: qty(1), remainingNetCredit: usd("297") }]);
    expect(replay(openPut, { ...roll, replacement: put })).toEqual({ ok: false, reason: "incompatible-roll", eventIndex: 1 });
    expect(replay(openPut, { ...roll, replacement: { ...call, expiry: "2030-01-25" } })).toEqual({ ok: false, reason: "incompatible-roll", eventIndex: 1 });
  });

  it("does not reserve shares twice or use another symbol as coverage; closing releases the shares", () => {
    expect(replay({ ...buyStock, symbol: "OTHER" }, openCall)).toEqual({ ok: false, reason: "insufficient-free-shares", eventIndex: 1 });
    expect(replay(buyStock, openCall, { ...openCall, id: "call-2" })).toEqual({ ok: false, reason: "insufficient-free-shares", eventIndex: 2 });
    const sell = event("sell", 19, { kind: "stock-sell", symbol: "DEMO", shares: 51, price: "23", fee: "1" });
    expect(replay(buyStock, openCall, sell)).toEqual({ ok: false, reason: "insufficient-free-shares", eventIndex: 2 });
    const close = event("close", 19, { kind: "short-close", positionId: "call-1", contracts: 1, premium: "1.25", fee: "2" });
    expect(ledger(buyStock, openCall, close, sell).symbols[0]).toMatchObject({ shares: qty(99), coveredShares: zero, realizedOptions: -usd("68") });
  });

  it("keeps reservations for simultaneous same-strike lots through partial assignment of only one lot", () => {
    const first = { ...openCall, contracts: 2 };
    const second = { ...openCall, id: "call-2" };
    const assigned = event("assigned", 25, { kind: "short-assign", positionId: "call-1", contracts: 1, fee: "0" });
    const [book] = ledger({ ...buyStock, shares: 300 }, first, second, assigned).symbols;
    expect(book).toMatchObject({
      shares: qty(200), coveredShares: qty(200),
      shortLots: [{ id: "call-1", contracts: qty(1) }, { id: "call-2", contracts: qty(1) }],
    });
  });

  it("separates dividends and standalone fees from trading P/L", () => {
    const result = ledger(
      event("dividend", 14, { kind: "dividend", symbol: "DEMO", cash: "13.25" }),
      event("fee", 15, { kind: "fee", cash: "2.25" }),
    );
    expect(result.totals).toMatchObject({
      cashFlow: usd("11"), dividends: usd("13.25"), standaloneFees: usd("2.25"), fees: usd("2.25"),
      realizedNet: usd("11"), realizedStock: zero, realizedOptions: zero,
    });
  });

  it("accepts identical event retries after newer events, but rejects conflicting IDs and foreign journals", () => {
    const result = ledger(openPut, assignPut, { ...openPut, premium: ".4", at: "2030-01-10T21:00:00.000Z" });
    expect(result.appliedEvents).toBe(2);
    expect(result.lastEventAt).toBe("2030-01-18T21:00:00.000Z");
    expect(replay(openPut, { ...openPut, fee: "2" })).toEqual({ ok: false, reason: "event-id-conflict", eventIndex: 1 });
    expect(replay(openPut, { ...openPut, journalId: "another-journal" })).toEqual({ ok: false, reason: "wrong-journal", eventIndex: 1 });
    expect(replay(assignPut, openPut)).toEqual({ ok: false, reason: "unknown-short-position", eventIndex: 0 });
    expect(replay(openPut, assignPut, { ...buyStock, at: "2030-01-17T21:00:00Z" })).toEqual({ ok: false, reason: "out-of-order", eventIndex: 2 });
  });

  it("rejects malformed or unsupported contract inputs and invalid settlement quantities without publishing partial state", () => {
    for (const candidate of [
      { ...openPut, premium: "-1" }, { ...openPut, premium: 1.20 }, { ...openPut, v: 2 },
      { ...openPut, at: "2030-02-30T21:00:00Z" }, { ...openPut, at: "2030-01-10T21:00:00+00:00" },
      { ...openPut, contract: { ...put, terms: "adjusted" } }, { ...openPut, contract: { ...put, expiry: "2030-02-30" } },
      { ...openPut, contracts: 1.2 }, { ...openPut, contracts: 1_000_001 },
    ]) expect(replay(candidate)).toEqual({ ok: false, reason: "invalid-event", eventIndex: 0 });
    expect(replay(openPut, { ...assignPut, contracts: 2 })).toEqual({ ok: false, reason: "excess-contracts", eventIndex: 1 });
  });
});
