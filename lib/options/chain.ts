import { parseUsd, type Fraction } from "./money";

export const DEMO_SYMBOL = "DEMO-ONLY";
const MAX_ROWS = 80;
const MAX_QUOTE_AGE_MS = 60_000;
const MAX_ALIGNMENT_MS = 30_000;
const zero = BigInt(0);

export type QuoteFlag =
  | "unsupported-terms" | "missing-side" | "zero-bid" | "crossed" | "wide"
  | "option-time-unusable" | "option-stale" | "underlying-unusable" | "underlying-stale" | "unaligned";

export type ChainContract = {
  id: string;
  underlyingSymbol: typeof DEMO_SYMBOL;
  expiry: string;
  right: "put" | "call";
  strike: string;
  terms: {
    exercise: "american" | "european" | "unknown";
    settlement: "physical" | "cash" | "unknown";
    multiplier: number | null;
    deliverableShares: number | null;
    adjusted: boolean | null;
  };
  quote: {
    bid: string | null;
    ask: string | null;
    observedAt: string | null;
    volume: number | null;
    openInterest: { count: number; asOfDate: string } | null;
  };
};

/** JSON-safe snapshot terms shared by the adapter, analysis, and preview. No real data status is enabled. */
export type DemoChainSnapshot = {
  schemaVersion: 1;
  snapshotId: string;
  asOf: string;
  sessionDate: string;
  dataStatus: "demo";
  source: "synthetic-fixture";
  currency: "USD";
  underlying: {
    symbol: typeof DEMO_SYMBOL;
    kind: "equity" | "etf";
    price: string | null;
    observedAt: string | null;
  };
  contracts: ChainContract[];
  rejectedRows: number;
};

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function money(value: unknown, positive = false): string | null {
  if (typeof value !== "string") return null;
  const parsed = parseUsd(value);
  return parsed === null || (positive && parsed === zero) ? null : value;
}

function count(value: unknown, min = 0): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= min ? value : null;
}

function date(value: unknown): string | null {
  if (typeof value !== "string" || value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : null;
}

function instant(value: unknown): string | null {
  if (typeof value !== "string" || value.length !== 20 || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)) return null;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().replace(".000Z", "Z") === value ? value : null;
}

function demoId(value: unknown): string | null {
  return typeof value === "string" && value.startsWith("demo-") && value.length > 5 &&
    value.length <= 64 && !/[^a-z0-9-]/.test(value) ? value : null;
}

function readContract(raw: unknown, sessionDate: string): ChainContract | null {
  const row = object(raw);
  if (!row || row.underlyingSymbol !== DEMO_SYMBOL || (row.right !== "put" && row.right !== "call")) return null;
  const id = demoId(row.id);
  const expiry = date(row.expiry);
  const strike = money(row.strike, true);
  if (!id || !expiry || expiry < sessionDate || !strike) return null;
  const terms = object(row.terms);
  const quote = object(row.quote);
  const oi = count(quote?.openInterest);
  const oiDate = date(quote?.openInterestDate);
  return {
    id, underlyingSymbol: DEMO_SYMBOL, expiry, right: row.right, strike,
    terms: {
      exercise: terms?.exercise === "american" || terms?.exercise === "european" ? terms.exercise : "unknown",
      settlement: terms?.settlement === "physical" || terms?.settlement === "cash" ? terms.settlement : "unknown",
      multiplier: count(terms?.multiplier, 1),
      deliverableShares: count(terms?.deliverableShares, 1),
      adjusted: typeof terms?.adjusted === "boolean" ? terms.adjusted : null,
    },
    quote: {
      bid: money(quote?.bid),
      ask: money(quote?.ask),
      observedAt: instant(quote?.observedAt),
      volume: count(quote?.volume),
      openInterest: oi !== null && oiDate && oiDate <= sessionDate ? { count: oi, asOfDate: oiDate } : null,
    },
  };
}

export function normalizeDemoChain(raw: unknown): DemoChainSnapshot | null {
  const snapshot = object(raw);
  if (!snapshot || snapshot.schemaVersion !== 1 || snapshot.dataStatus !== "demo" ||
      snapshot.source !== "synthetic-fixture" || snapshot.currency !== "USD" ||
      !Array.isArray(snapshot.contracts) || snapshot.contracts.length > MAX_ROWS) return null;
  const snapshotId = demoId(snapshot.snapshotId);
  const asOf = instant(snapshot.asOf);
  const sessionDate = date(snapshot.sessionDate);
  const underlying = object(snapshot.underlying);
  if (!snapshotId || !asOf || !sessionDate || sessionDate !== asOf.slice(0, 10) ||
      underlying?.symbol !== DEMO_SYMBOL || (underlying.kind !== "equity" && underlying.kind !== "etf")) return null;

  // Reject all rows sharing an ID or a standard contract identity so selection cannot depend on input ordering.
  const candidates = snapshot.contracts.map((row) => readContract(row, sessionDate))
    .filter((row): row is ChainContract => row !== null);
  const standardKey = (row: ChainContract) => `${row.expiry}:${row.right}:${parseUsd(row.strike)}`;
  const ids = new Map<string, number>();
  const standardContracts = new Map<string, number>();
  for (const row of candidates) {
    ids.set(row.id, (ids.get(row.id) ?? 0) + 1);
    if (isStandard(row)) {
      const key = standardKey(row);
      standardContracts.set(key, (standardContracts.get(key) ?? 0) + 1);
    }
  }
  const contracts = candidates.filter((row) => ids.get(row.id) === 1 &&
      (!isStandard(row) || standardContracts.get(standardKey(row)) === 1))
    .sort((a, b) => {
      if (a.expiry !== b.expiry) return a.expiry < b.expiry ? -1 : 1;
      const difference = parseUsd(a.strike)! - parseUsd(b.strike)!;
      return difference < zero ? -1 : difference > zero ? 1 : a.id < b.id ? -1 : 1;
    });

  return {
    schemaVersion: 1, dataStatus: "demo", source: "synthetic-fixture", currency: "USD",
    snapshotId, asOf, sessionDate, contracts, rejectedRows: snapshot.contracts.length - contracts.length,
    underlying: {
      symbol: DEMO_SYMBOL,
      kind: underlying.kind,
      price: money(underlying.price, true),
      observedAt: instant(underlying.observedAt),
    },
  };
}

function isStandard({ terms }: ChainContract) {
  return terms.exercise === "american" && terms.settlement === "physical" &&
    terms.multiplier === 100 && terms.deliverableShares === 100 && terms.adjusted === false;
}

export function assessDemoQuote(snapshot: DemoChainSnapshot, contract: ChainContract) {
  const flags: QuoteFlag[] = [];
  const bid = contract.quote.bid === null ? null : parseUsd(contract.quote.bid);
  const ask = contract.quote.ask === null ? null : parseUsd(contract.quote.ask);
  const snapshotTime = Date.parse(snapshot.asOf);
  const optionTime = contract.quote.observedAt ? Date.parse(contract.quote.observedAt) : null;
  const underlyingTime = snapshot.underlying.observedAt ? Date.parse(snapshot.underlying.observedAt) : null;
  const validOptionTime = optionTime !== null && optionTime <= snapshotTime;
  const validUnderlyingTime = underlyingTime !== null && underlyingTime <= snapshotTime;
  if (!isStandard(contract)) flags.push("unsupported-terms");
  if (bid === null || ask === null) flags.push("missing-side");
  if (bid === zero) flags.push("zero-bid");
  if (bid !== null && ask !== null && bid > ask) flags.push("crossed");
  if (!validOptionTime) flags.push("option-time-unusable");
  else if (snapshotTime - optionTime > MAX_QUOTE_AGE_MS) flags.push("option-stale");
  if (!validUnderlyingTime || snapshot.underlying.price === null) flags.push("underlying-unusable");
  else if (snapshotTime - underlyingTime > MAX_QUOTE_AGE_MS) flags.push("underlying-stale");
  if (validOptionTime && validUnderlyingTime && Math.abs(optionTime - underlyingTime) > MAX_ALIGNMENT_MS) flags.push("unaligned");

  const spread = bid !== null && ask !== null && ask >= bid ? ask - bid : null;
  const spreadRatio: Fraction | null = spread !== null && bid !== null && ask !== null && bid + ask > zero
    ? { numerator: BigInt(2) * spread, denominator: bid + ask }
    : null;
  if (bid !== null && bid > zero && spreadRatio && BigInt(4) * spreadRatio.numerator > spreadRatio.denominator) flags.push("wide");
  return {
    flags, spread, spreadRatio,
    // This is a hypothetical opening credit, never an executable price or a real data fallback.
    illustrativeBid: flags.length === 0 ? contract.quote.bid : null,
  };
}
