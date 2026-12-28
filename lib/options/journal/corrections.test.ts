import { describe, expect, it } from "vitest";
import { parseUsd } from "../money";
import { replayAuditedJournal } from "./corrections";

const journalId = "demo-journal";
const usd = (value: string) => parseUsd(value)!;
const stock = {
  v: 1, journalId, id: "buy", at: "2030-01-10T21:00:00Z",
  kind: "stock-buy", symbol: "DEMO", shares: 100, price: "20", fee: "1",
};
const call = {
  v: 1, journalId, id: "open", at: "2030-01-11T21:00:00Z",
  kind: "short-open", contracts: 1, premium: "0.60", fee: "1",
  contract: { symbol: "DEMO", right: "call", strike: "22", expiry: "2030-01-25", terms: "standard-us-equity-etf" },
};
const assign = {
  v: 1, journalId, id: "assign", at: "2030-01-25T21:00:00Z",
  kind: "short-assign", positionId: "open", contracts: 1, fee: "5",
};
const originals = [stock, call, assign];
const correction = (id: string, changes: readonly unknown[], extra: Record<string, unknown> = {}) => ({
  v: 1, journalId, id, recordedAt: "2030-01-27T21:00:00Z", changes, ...extra,
});
const changeCost = (price: string) => ({
  action: "replace", targetId: "buy",
  replacement: { kind: "stock-buy", symbol: "DEMO", shares: 100, price, fee: "1" },
});
const deactivate = (targetId: string) => ({ action: "void", targetId });
const restore = (targetId: string) => ({ action: "restore", targetId });

describe("append-only options journal corrections", () => {
  it("reconciles a corrected acquisition cost while preserving the original and its reference identity", () => {
    const snapshot = structuredClone(originals);
    const result = replayAuditedJournal(journalId, originals, [correction("fix-cost", [changeCost("21")])]);
    expect(result).toMatchObject({
      ok: true, value: { appliedEvents: 3, totals: { realizedStock: usd("94"), realizedOptions: usd("59"), cashFlow: usd("153") } },
      audit: [{ id: "fix-cost", recordedAt: "2030-01-27T21:00:00.000Z", changes: [{ action: "replace", targetId: "buy" }] }],
    });
    expect(originals).toEqual(snapshot);
    expect(replayAuditedJournal(journalId, originals, [])).toMatchObject({ ok: true, value: { totals: { cashFlow: usd("253") } } });
  });

  it("voids connected events as an atomic batch, and restores them in a second appended batch", () => {
    const voidTrade = correction("void-call", [deactivate("open"), deactivate("assign")]);
    expect(replayAuditedJournal(journalId, originals, [voidTrade])).toMatchObject({ ok: true, value: {
      appliedEvents: 1, symbols: [{ shares: BigInt(100), stockLots: [{ id: "buy", cost: usd("2001") }], shortLots: [] }],
    } });
    const restoreTrade = correction("restore-call", [restore("open"), restore("assign")]);
    expect(replayAuditedJournal(journalId, originals, [voidTrade, restoreTrade])).toMatchObject({
      ok: true, value: { appliedEvents: 3, totals: { cashFlow: usd("253") } },
      audit: [{ id: "void-call" }, { id: "restore-call" }],
    });
  });

  it("rejects orphaned trades, newly uncovered calls, and an invalid intermediate correction", () => {
    expect(replayAuditedJournal(journalId, originals, [
      correction("bad-void", [deactivate("open")]), correction("later", [deactivate("assign")]),
    ])).toEqual({ ok: false, phase: "corrections", reason: "imbalanced-journal", replayReason: "unknown-short-position", correctionIndex: 0 });
    expect(replayAuditedJournal(journalId, originals, [correction("bad-stock", [deactivate("buy")])]))
      .toEqual({ ok: false, phase: "corrections", reason: "imbalanced-journal", replayReason: "insufficient-free-shares", correctionIndex: 0 });
  });

  it("accepts equivalent correction retries without duplicating audit state or reapplying them", () => {
    const first = correction("change-cost", [changeCost("21"), deactivate("assign")]);
    const next = correction("restore-assignment", [restore("assign")], { recordedAt: "2030-01-28T21:00:00Z" });
    const retry = correction("change-cost", [deactivate("assign"), changeCost("21.00")], { recordedAt: "2030-01-27T21:00:00.000Z" });
    const result = replayAuditedJournal(journalId, originals, [first, next, retry]);
    expect(result).toMatchObject({
      ok: true, value: { appliedEvents: 3, totals: { cashFlow: usd("153") } },
      audit: [{ id: "change-cost" }, { id: "restore-assignment" }],
    });
    expect(replayAuditedJournal(journalId, originals, [first, correction("change-cost", [changeCost("23")])]))
      .toEqual({ ok: false, phase: "corrections", reason: "id-conflict", correctionIndex: 1 });
  });

  it("rejects wrong scope, missing targets, duplicate changes and invalid correction chronology", () => {
    const check = (attempt: unknown, reason: string) => expect(replayAuditedJournal(journalId, originals, [attempt]))
      .toEqual({ ok: false, phase: "corrections", reason, correctionIndex: 0 });
    check(correction("other", [changeCost("21")], { journalId: "different" }), "wrong-journal");
    check(correction("buy", [changeCost("21")]), "id-conflict");
    check(correction("unknown", [deactivate("different")]), "unknown-target");
    check(correction("duplicate", [deactivate("buy"), changeCost("22")]), "invalid-correction");
    check(correction("future", [deactivate("assign")], { recordedAt: "2030-01-12T21:00:00Z" }), "target-not-yet-effective");
    expect(replayAuditedJournal(journalId, originals, [
      correction("change-cost", [changeCost("21")]), correction("old-entry", [restore("buy")], { recordedAt: "2030-01-26T21:00:00Z" }),
    ])).toEqual({ ok: false, phase: "corrections", reason: "out-of-order", correctionIndex: 1 });
  });

  it("prevents changing event identity, kind or scope through the replacement payload", () => {
    for (const mutated of [
      { ...changeCost("21").replacement, id: "other" },
      { ...changeCost("21").replacement, at: "2030-01-01T10:00:00Z" },
      { ...changeCost("21").replacement, journalId: "other" },
      { ...changeCost("21").replacement, kind: "stock-sell" },
    ]) {
      expect(replayAuditedJournal(journalId, originals, [
        correction("mutated", [{ action: "replace", targetId: "buy", replacement: mutated }]),
      ])).toEqual({ ok: false, phase: "corrections", reason: "invalid-replacement", correctionIndex: 0 });
    }
    expect(replayAuditedJournal(journalId, [call], [correction("mask-bad-input", [deactivate("open")])]))
      .toEqual({ ok: false, phase: "events", reason: "insufficient-free-shares", eventIndex: 0 });
  });
});
