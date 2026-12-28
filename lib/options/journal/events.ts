import { parseUsd, USD_SCALE } from "../money";

type Envelope = { v: 1; id: string; journalId: string; at: string };
export type JournalContract = {
  symbol: string;
  right: "put" | "call";
  expiry: string;
  strike: bigint;
};

type Event =
  | { kind: "stock-buy" | "stock-sell"; symbol: string; shares: bigint; price: bigint; fee: bigint }
  | { kind: "short-open"; contract: JournalContract; contracts: bigint; premium: bigint; fee: bigint }
  | { kind: "short-close"; positionId: string; contracts: bigint; premium: bigint; fee: bigint }
  | { kind: "short-expire" | "short-assign"; positionId: string; contracts: bigint; fee: bigint }
  | { kind: "short-roll"; positionId: string; contracts: bigint; closingPremium: bigint; closingFee: bigint;
    replacement: JournalContract; openingPremium: bigint; openingFee: bigint }
  | { kind: "dividend"; symbol: string; cash: bigint }
  | { kind: "fee"; cash: bigint };

export type JournalEvent = Envelope & Event;
const zero = BigInt(0);

function record(input: unknown): Record<string, unknown> | null {
  return input !== null && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : null;
}

export function journalId(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 && value.length <= 64 && !/[^a-zA-Z0-9_-]/.test(value) ? value : null;
}

export function journalSymbol(value: unknown): string | null {
  return typeof value === "string" && value.length <= 12 && !/[^A-Z0-9.-]/.test(value) &&
    /^[A-Z][A-Z0-9]*(?:[.-][A-Z0-9]+)?$/.test(value) ? value : null;
}

function expiryDate(value: unknown): string | null {
  if (typeof value !== "string" || value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : null;
}

export function journalTimestamp(value: unknown): string | null {
  if (typeof value !== "string" || (value.length !== 20 && value.length !== 24) ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return null;
  const canonical = value.length === 20 ? `${value.slice(0, -1)}.000Z` : value;
  const parsed = new Date(canonical);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString() === canonical ? canonical : null;
}

function amount(value: unknown) {
  return typeof value === "string" ? parseUsd(value) : null;
}

function quantity(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1 && value <= 1_000_000 ? BigInt(value) : null;
}

export function readJournalContract(input: unknown): JournalContract | null {
  const row = record(input);
  if (!row || row.terms !== "standard-us-equity-etf" || (row.right !== "put" && row.right !== "call")) return null;
  const symbol = journalSymbol(row.symbol);
  const expiry = expiryDate(row.expiry);
  const strike = amount(row.strike);
  return symbol && expiry && strike !== null && strike > zero ? { symbol, expiry, strike, right: row.right } : null;
}

/** Boundary for JSON-shaped event inputs. Keep only the versioned accounting fields. */
export function readJournalEvent(raw: unknown): JournalEvent | null {
  const row = record(raw);
  if (!row || row.v !== 1) return null;
  const id = journalId(row.id);
  const scope = journalId(row.journalId);
  const at = journalTimestamp(row.at);
  if (!id || !scope || !at) return null;
  const envelope = { v: 1 as const, id, journalId: scope, at };

  const kind = row.kind;
  if (kind === "stock-buy" || kind === "stock-sell") {
    const symbol = journalSymbol(row.symbol);
    const shares = quantity(row.shares);
    const price = amount(row.price);
    const fee = amount(row.fee);
    return symbol && shares !== null && price !== null && fee !== null ? { ...envelope, kind, symbol, shares, price, fee } : null;
  }
  if (kind === "dividend" || kind === "fee") {
    const cash = amount(row.cash);
    if (cash === null || cash <= zero) return null;
    if (kind === "fee") return { ...envelope, kind, cash };
    const symbol = journalSymbol(row.symbol);
    return symbol ? { ...envelope, kind, cash, symbol } : null;
  }
  const contracts = quantity(row.contracts);
  if (contracts === null) return null;
  if (kind === "short-open") {
    const opened = readJournalContract(row.contract);
    const premium = amount(row.premium);
    const fee = amount(row.fee);
    return opened && premium !== null && fee !== null ? { ...envelope, kind, contract: opened, contracts, premium, fee } : null;
  }
  const positionId = journalId(row.positionId);
  if (!positionId) return null;
  if (kind === "short-close") {
    const premium = amount(row.premium);
    const fee = amount(row.fee);
    return premium !== null && fee !== null ? { ...envelope, kind, positionId, contracts, premium, fee } : null;
  }
  if (kind === "short-expire" || kind === "short-assign") {
    const fee = amount(row.fee);
    return fee !== null ? { ...envelope, kind, positionId, contracts, fee } : null;
  }
  if (kind === "short-roll") {
    const replacement = readJournalContract(row.replacement);
    const closingPremium = amount(row.closingPremium);
    const closingFee = amount(row.closingFee);
    const openingPremium = amount(row.openingPremium);
    const openingFee = amount(row.openingFee);
    return replacement && closingPremium !== null && closingFee !== null && openingPremium !== null && openingFee !== null
      ? { ...envelope, kind, positionId, contracts, closingPremium, closingFee, replacement, openingPremium, openingFee }
      : null;
  }
  return null;
}

function usd(ticks: bigint) {
  return `${ticks / USD_SCALE}.${(ticks % USD_SCALE).toString().padStart(4, "0")}`;
}

function writeContract(contract: JournalContract) {
  return { ...contract, strike: usd(contract.strike), terms: "standard-us-equity-etf" };
}

/** JSON-safe allowlist for persistence. Write only fields validated by readJournalEvent. */
export function writeJournalEvent(event: JournalEvent): Record<string, unknown> {
  const { v, id, journalId: scope, at, kind } = event;
  const envelope = { v, id, journalId: scope, at, kind };
  switch (kind) {
    case "stock-buy":
    case "stock-sell":
      return { ...envelope, symbol: event.symbol, shares: Number(event.shares), price: usd(event.price), fee: usd(event.fee) };
    case "short-open":
      return { ...envelope, contract: writeContract(event.contract), contracts: Number(event.contracts), premium: usd(event.premium), fee: usd(event.fee) };
    case "short-close":
      return { ...envelope, positionId: event.positionId, contracts: Number(event.contracts), premium: usd(event.premium), fee: usd(event.fee) };
    case "short-expire":
    case "short-assign":
      return { ...envelope, positionId: event.positionId, contracts: Number(event.contracts), fee: usd(event.fee) };
    case "short-roll":
      return { ...envelope, positionId: event.positionId, contracts: Number(event.contracts), replacement: writeContract(event.replacement),
        closingPremium: usd(event.closingPremium), closingFee: usd(event.closingFee),
        openingPremium: usd(event.openingPremium), openingFee: usd(event.openingFee) };
    case "dividend":
      return { ...envelope, symbol: event.symbol, cash: usd(event.cash) };
    case "fee":
      return { ...envelope, cash: usd(event.cash) };
  }
}
