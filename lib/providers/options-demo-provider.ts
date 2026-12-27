import { DEMO_SYMBOL, normalizeDemoChain } from "../options/chain";

const firstExpiry = "2030-01-18";
const secondExpiry = "2030-01-25";
const standard = { exercise: "american", settlement: "physical", multiplier: 100, deliverableShares: 100, adjusted: false };
const alignedTime = "2030-01-15T14:59:50Z";

function row(id: string, right: "put" | "call", expiry: string, strike: string, bid: string | null, ask: string | null, {
  terms = standard,
  observedAt = alignedTime,
  volume = 12,
  openInterest = 42,
}: { terms?: typeof standard; observedAt?: string; volume?: number | null; openInterest?: number | null } = {}) {
  return {
    id: `demo-${id}`, underlyingSymbol: DEMO_SYMBOL, right, expiry, strike, terms,
    quote: { bid, ask, observedAt, volume, openInterest, openInterestDate: "2030-01-14" },
  };
}

/** Hand-authored fictional values; no upstream feed, ticker, or recorded vendor payload. */
export const demoChainFixture = {
  schemaVersion: 1,
  snapshotId: "demo-chain-v1",
  asOf: "2030-01-15T15:00:00Z",
  sessionDate: "2030-01-15",
  dataStatus: "demo",
  source: "synthetic-fixture",
  currency: "USD",
  underlying: { symbol: DEMO_SYMBOL, kind: "equity", price: "21", observedAt: "2030-01-15T14:59:55Z" },
  contracts: [
    row("jan18-put-20", "put", firstExpiry, "20", "0.40", "0.45"),
    row("jan18-call-22", "call", firstExpiry, "22", "0.60", "0.70"),
    row("jan18-put-19", "put", firstExpiry, "19", "0", "0.10", { volume: 0, openInterest: 0 }),
    row("jan18-put-21", "put", firstExpiry, "21", "0.90", "0.85"),
    row("jan18-call-21", "call", firstExpiry, "21", "0.80", "0.90", { observedAt: "2030-01-15T14:57:30Z" }),
    row("jan18-call-23", "call", firstExpiry, "23", "0.25", null, { volume: null, openInterest: null }),
    row("jan18-put-22-adjusted", "put", firstExpiry, "22", "1.10", "1.20", {
      terms: { ...standard, deliverableShares: 125, adjusted: true },
    }),
    row("jan25-put-20", "put", secondExpiry, "20", "0.65", "0.75"),
    row("jan25-call-22", "call", secondExpiry, "22", "0.95", "1.05"),
    row("jan25-call-23", "call", secondExpiry, "23", "0.35", "0.80"),
    row("jan25-put-19", "put", secondExpiry, "19", "0.35", "0.40", { observedAt: "2030-01-15T14:59:15Z" }),
  ],
};

/** Only route server code calls this adapter; it has no network or credentials. */
export function getDemoOptionsChain() {
  return normalizeDemoChain(demoChainFixture);
}

export function isOptionsChainDemoEnabled() {
  return process.env.OPTIONS_CHAIN_DEMO === "1";
}
