import { STANDARD_MULTIPLIER } from "../calculators";
import { journalId, readJournalEvent, type JournalContract, type JournalEvent } from "./events";

const zero = BigInt(0);
const sharesPerContract = BigInt(STANDARD_MULTIPLIER);

type StockLot = { id: string; at: string; originalShares: bigint; soldShares: bigint; totalCost: bigint };
type ShortLot = { id: string; at: string; contract: JournalContract; originalContracts: bigint; closedContracts: bigint;
  grossCredit: bigint; openingFee: bigint };
type Book = {
  lots: StockLot[];
  firstLot: number;
  shorts: Map<string, ShortLot>;
  shares: bigint;
  coveredShares: bigint;
  grossPutCollateral: bigint;
  cashFlow: bigint;
  realizedOptions: bigint;
  realizedStock: bigint;
  dividends: bigint;
  fees: bigint;
};

function emptyBook(): Book {
  return {
    lots: [], firstLot: 0, shorts: new Map(), shares: zero, coveredShares: zero, grossPutCollateral: zero,
    cashFlow: zero, realizedOptions: zero, realizedStock: zero, dividends: zero, fees: zero,
  };
}

/** Allocate fixed-point amounts by cumulative quantity, so partial closures never lose a rounding remainder. */
function allocate(total: bigint, previous: bigint, portion: bigint, whole: bigint) {
  return total * (previous + portion) / whole - total * previous / whole;
}

function buyStock(book: Book, id: string, at: string, shares: bigint, price: bigint, fee: bigint) {
  const totalCost = price * shares + fee;
  book.lots.push({ id, at, originalShares: shares, soldShares: zero, totalCost });
  book.shares += shares;
  book.cashFlow -= totalCost;
  book.fees += fee;
}

function sellStock(book: Book, shares: bigint, price: bigint, fee: bigint) {
  let remaining = shares;
  let basis = zero;
  while (remaining > zero) {
    const lot = book.lots[book.firstLot];
    const remainingLotShares = lot.originalShares - lot.soldShares;
    const used = remaining < remainingLotShares ? remaining : remainingLotShares;
    basis += allocate(lot.totalCost, lot.soldShares, used, lot.originalShares);
    lot.soldShares += used;
    remaining -= used;
    if (lot.soldShares === lot.originalShares) book.firstLot++;
  }
  const proceeds = price * shares - fee;
  book.shares -= shares;
  book.cashFlow += proceeds;
  book.fees += fee;
  book.realizedStock += proceeds - basis;
}

function openShort(book: Book, id: string, at: string, contract: JournalContract, contracts: bigint, premium: bigint, fee: bigint) {
  const shares = contracts * sharesPerContract;
  const grossCredit = premium * shares;
  if (contract.right === "call") book.coveredShares += shares;
  else book.grossPutCollateral += contract.strike * shares;
  book.shorts.set(id, { id, at, contract, originalContracts: contracts, closedContracts: zero, grossCredit, openingFee: fee });
  book.cashFlow += grossCredit - fee;
  book.fees += fee;
}

function settleShort(book: Book, lot: ShortLot, contracts: bigint, premium: bigint, fee: bigint) {
  const shares = contracts * sharesPerContract;
  const openingCredit = allocate(lot.grossCredit, lot.closedContracts, contracts, lot.originalContracts) -
    allocate(lot.openingFee, lot.closedContracts, contracts, lot.originalContracts);
  const closeDebit = premium * shares + fee;
  book.cashFlow -= closeDebit;
  book.fees += fee;
  book.realizedOptions += openingCredit - closeDebit;
  if (lot.contract.right === "call") book.coveredShares -= shares;
  else book.grossPutCollateral -= lot.contract.strike * shares;
  lot.closedContracts += contracts;
  if (lot.closedContracts === lot.originalContracts) book.shorts.delete(lot.id);
}

function summarize(symbol: string, book: Book) {
  return {
    symbol, shares: book.shares, coveredShares: book.coveredShares, grossPutCollateral: book.grossPutCollateral,
    cashFlow: book.cashFlow, realizedOptions: book.realizedOptions, realizedStock: book.realizedStock,
    dividends: book.dividends, fees: book.fees,
    stockLots: book.lots.slice(book.firstLot).map(({ id, at, originalShares, soldShares, totalCost }) => ({
      id, at, shares: originalShares - soldShares,
      cost: totalCost - allocate(totalCost, zero, soldShares, originalShares),
    })),
    shortLots: Array.from(book.shorts.values(), ({ id, at, contract, originalContracts, closedContracts, grossCredit, openingFee }) => ({
      id, at, contract, contracts: originalContracts - closedContracts,
      remainingNetCredit: grossCredit - openingFee -
        (allocate(grossCredit, zero, closedContracts, originalContracts) - allocate(openingFee, zero, closedContracts, originalContracts)),
    })),
  };
}

type LedgerError = "invalid-journal" | "invalid-event" | "wrong-journal" | "event-id-conflict" | "out-of-order" |
  "insufficient-free-shares" | "unknown-short-position" | "excess-contracts" | "incompatible-roll";

function fail(reason: LedgerError, eventIndex: number) {
  return { ok: false as const, reason, eventIndex };
}

function fingerprint(event: JournalEvent) {
  return JSON.stringify(event, (_, value: unknown) => typeof value === "bigint" ? value.toString() : value);
}

/**
 * Replay one already-authorized journal's ordered events. A rejected event returns no partial state.
 * The journal ID guard is not authorization; caller-side account ownership is required before storage or retrieval.
 */
export function replayTradeJournal(scope: string, events: readonly unknown[]) {
  if (!journalId(scope)) return fail("invalid-journal", -1);
  const books = new Map<string, Book>();
  const positionSymbols = new Map<string, string>();
  const accepted = new Map<string, string>();
  let standaloneFees = zero;
  let lastEventAt: string | null = null;
  function getBook(symbol: string) {
    const existing = books.get(symbol);
    if (existing) return existing;
    const book = emptyBook();
    books.set(symbol, book);
    return book;
  }

  for (const [index, raw] of events.entries()) {
    const event = readJournalEvent(raw);
    if (!event) return fail("invalid-event", index);
    if (event.journalId !== scope) return fail("wrong-journal", index);
    const signature = fingerprint(event);
    const previous = accepted.get(event.id);
    if (previous !== undefined) {
      if (previous !== signature) return fail("event-id-conflict", index);
      continue;
    }
    if (lastEventAt !== null && event.at < lastEventAt) return fail("out-of-order", index);
    accepted.set(event.id, signature);
    lastEventAt = event.at;

    switch (event.kind) {
      case "fee":
        standaloneFees += event.cash;
        break;
      case "dividend": {
        const book = getBook(event.symbol);
        book.cashFlow += event.cash;
        book.dividends += event.cash;
        break;
      }
      case "stock-buy":
        buyStock(getBook(event.symbol), event.id, event.at, event.shares, event.price, event.fee);
        break;
      case "stock-sell": {
        const book = getBook(event.symbol);
        if (event.shares > book.shares - book.coveredShares) return fail("insufficient-free-shares", index);
        sellStock(book, event.shares, event.price, event.fee);
        break;
      }
      case "short-open": {
        const { contract } = event;
        const book = getBook(contract.symbol);
        if (contract.right === "call" && event.contracts * sharesPerContract > book.shares - book.coveredShares) {
          return fail("insufficient-free-shares", index);
        }
        openShort(book, event.id, event.at, contract, event.contracts, event.premium, event.fee);
        positionSymbols.set(event.id, contract.symbol);
        break;
      }
      default: {
        const symbol = positionSymbols.get(event.positionId);
        const book = symbol ? books.get(symbol) : undefined;
        const lot = book?.shorts.get(event.positionId);
        if (!book || !lot) return fail("unknown-short-position", index);
        if (event.contracts > lot.originalContracts - lot.closedContracts) return fail("excess-contracts", index);
        const { contract } = lot;
        switch (event.kind) {
          case "short-close":
            settleShort(book, lot, event.contracts, event.premium, event.fee);
            break;
          case "short-expire":
            settleShort(book, lot, event.contracts, zero, event.fee);
            break;
          case "short-assign": {
            const shares = event.contracts * sharesPerContract;
            settleShort(book, lot, event.contracts, zero, zero);
            if (contract.right === "put") buyStock(book, event.id, event.at, shares, contract.strike, event.fee);
            else sellStock(book, shares, contract.strike, event.fee);
            break;
          }
          case "short-roll": {
            const next = event.replacement;
            if (contract.symbol !== next.symbol || contract.right !== next.right ||
              (contract.strike === next.strike && contract.expiry === next.expiry)) return fail("incompatible-roll", index);
            settleShort(book, lot, event.contracts, event.closingPremium, event.closingFee);
            openShort(book, event.id, event.at, next, event.contracts, event.openingPremium, event.openingFee);
            positionSymbols.set(event.id, next.symbol);
            break;
          }
        }
        if (!book.shorts.has(event.positionId)) positionSymbols.delete(event.positionId);
      }
    }
  }

  const symbols = Array.from(books.keys()).sort().map((symbol) => summarize(symbol, getBook(symbol)));
  const totals = symbols.reduce((total, symbol) => ({
    cashFlow: total.cashFlow + symbol.cashFlow,
    realizedOptions: total.realizedOptions + symbol.realizedOptions,
    realizedStock: total.realizedStock + symbol.realizedStock,
    dividends: total.dividends + symbol.dividends,
    fees: total.fees + symbol.fees,
    grossPutCollateral: total.grossPutCollateral + symbol.grossPutCollateral,
  }), { cashFlow: -standaloneFees, realizedOptions: zero, realizedStock: zero, dividends: zero,
    fees: standaloneFees, grossPutCollateral: zero });
  const realizedNet = totals.realizedOptions + totals.realizedStock + totals.dividends - standaloneFees;
  return { ok: true as const, value: { symbols, totals: { ...totals, standaloneFees, realizedNet }, lastEventAt, appliedEvents: accepted.size } };
}

export type JournalSnapshot = Extract<ReturnType<typeof replayTradeJournal>, { ok: true }>["value"];
