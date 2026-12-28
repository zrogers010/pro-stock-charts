import { describe, expect, it } from "vitest";
import { readJournalEvent, writeJournalEvent } from "./events";

const envelope = { v: 1, id: "event", journalId: "journal", at: "2030-01-10T21:00:00Z" };
const contract = { symbol: "DEMO", expiry: "2030-01-18", right: "put", strike: "20.0001", terms: "standard-us-equity-etf" };
const settlement = { contracts: 2, positionId: "original-short", fee: "0.0001" };

describe("journal persistence codec", () => {
  it.each([
    { kind: "stock-buy", symbol: "DEMO", shares: 150, price: "20.01", fee: "1" },
    { kind: "stock-sell", symbol: "DEMO", shares: 50, price: "0", fee: "0" },
    { kind: "short-open", contract, contracts: 2, premium: ".1459", fee: "0.0001" },
    { kind: "short-close", ...settlement, premium: "0.20" },
    { kind: "short-expire", ...settlement },
    { kind: "short-assign", ...settlement },
    { kind: "short-roll", contracts: 2, positionId: "original-short", closingPremium: "0.10", closingFee: "0.01",
      replacement: { ...contract, expiry: "2030-01-25", note: "nested metadata" }, openingPremium: "0.20", openingFee: "0.01" },
    { kind: "dividend", symbol: "DEMO", cash: "0.0001" },
    { kind: "fee", cash: "0.0001" },
  ])("round-trips $kind without storing not-needed fields", (trade) => {
    const event = readJournalEvent({ ...envelope, ...trade, note: "top-level metadata" });
    expect(event).not.toBeNull();
    const serialized = JSON.stringify(writeJournalEvent(event!));
    expect(serialized).not.toContain("metadata");
    expect(readJournalEvent(JSON.parse(serialized))).toEqual(event);
  });
});
