import { STANDARD_MULTIPLIER } from "../calculators";
import { parseUsd } from "../money";
import { journalSymbol, journalTimestamp, readJournalContract, type JournalContract } from "./events";
import type { JournalSnapshot } from "./ledger";

const zero = BigInt(0);
const sharesPerContract = BigInt(STANDARD_MULTIPLIER);

type ObservedMark = { at: string; price: bigint };
type Mark = { state: "missing" } | ({ state: "priced" | "stale" } & ObservedMark);
type ValuationPolicy = { asOf: string; maxAgeSeconds: number };
type ValuationError = "invalid-policy" | "valuation-before-journal" | "invalid-mark" | "future-mark" | "ambiguous-mark";

function optionKey({ symbol, right, expiry, strike }: JournalContract) {
  return `option:${symbol}:${right}:${expiry}:${strike}`;
}

function readMark(raw: unknown) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const row = raw as Record<string, unknown>;
  const at = journalTimestamp(row.at);
  const price = typeof row.price === "string" ? parseUsd(row.price) : null;
  if (!at || price === null) return null;
  if (row.kind === "stock") {
    const symbol = journalSymbol(row.symbol);
    return symbol ? { key: `stock:${symbol}`, at, price } : null;
  }
  if (row.kind === "option") {
    const contract = readJournalContract(row.contract);
    return contract ? { key: optionKey(contract), at, price } : null;
  }
  return null;
}

function fail(reason: ValuationError, markIndex: number | null = null) {
  return { ok: false as const, reason, markIndex };
}

/** Value a replayed snapshot using explicitly supplied marks. It is not a market-data adapter. */
export function valueTradeJournal(snapshot: JournalSnapshot, marks: readonly unknown[], policy: ValuationPolicy) {
  const asOf = journalTimestamp(policy.asOf);
  if (!asOf || !Number.isSafeInteger(policy.maxAgeSeconds) || policy.maxAgeSeconds < 0) return fail("invalid-policy");
  if (snapshot.lastEventAt !== null && asOf < snapshot.lastEventAt) return fail("valuation-before-journal");

  const observations = new Map<string, ObservedMark>();
  for (const [index, raw] of marks.entries()) {
    const mark = readMark(raw);
    if (!mark) return fail("invalid-mark", index);
    if (mark.at > asOf) return fail("future-mark", index);
    const previous = observations.get(mark.key);
    if (previous && (previous.at !== mark.at || previous.price !== mark.price)) return fail("ambiguous-mark", index);
    observations.set(mark.key, { at: mark.at, price: mark.price });
  }

  const asOfTime = Date.parse(asOf);
  const coverage = { priced: 0, missing: 0, stale: 0 };
  let pricedUnrealized = zero;
  let markedStockValue = zero;
  let markedOptionLiability = zero;
  function getMark(key: string): Mark {
    const observation = observations.get(key);
    if (!observation) {
      coverage.missing++;
      return { state: "missing" };
    }
    if ((asOfTime - Date.parse(observation.at)) / 1_000 > policy.maxAgeSeconds) {
      coverage.stale++;
      return { state: "stale", ...observation };
    }
    coverage.priced++;
    return { state: "priced", ...observation };
  }

  const symbols = snapshot.symbols.filter((book) => book.shares > zero || book.shortLots.length > 0).map((book) => {
    const stock = book.shares > zero ? (() => {
      const mark = getMark(`stock:${book.symbol}`);
      const cost = book.stockLots.reduce((total, lot) => total + lot.cost, zero);
      const marketValue = mark.state === "priced" ? mark.price * book.shares : null;
      const unrealized = marketValue === null ? null : marketValue - cost;
      if (marketValue !== null && unrealized !== null) {
        markedStockValue += marketValue;
        pricedUnrealized += unrealized;
      }
      return { cost, mark, marketValue, unrealized };
    })() : null;

    const shortGroups = new Map<string, { contract: JournalContract; contracts: bigint; netCredit: bigint; grossCollateral: bigint }>();
    for (const lot of book.shortLots) {
      const key = optionKey(lot.contract);
      const previous = shortGroups.get(key);
      const collateral = lot.contract.right === "put" ? lot.contract.strike * sharesPerContract * lot.contracts : zero;
      shortGroups.set(key, {
        contract: lot.contract,
        contracts: (previous?.contracts ?? zero) + lot.contracts,
        netCredit: (previous?.netCredit ?? zero) + lot.remainingNetCredit,
        grossCollateral: (previous?.grossCollateral ?? zero) + collateral,
      });
    }
    const collateralByExpiry = new Map<string, bigint>();
    const options = Array.from(shortGroups.entries())
      .sort(([, { contract: a }], [, { contract: b }]) => {
        if (a.expiry !== b.expiry) return a.expiry < b.expiry ? -1 : 1;
        if (a.right !== b.right) return a.right < b.right ? -1 : 1;
        return a.strike < b.strike ? -1 : a.strike > b.strike ? 1 : 0;
      })
      .map(([key, group]) => {
        const { expiry, right } = group.contract;
        if (right === "put") collateralByExpiry.set(expiry, (collateralByExpiry.get(expiry) ?? zero) + group.grossCollateral);
        const mark = getMark(key);
        const liability = mark.state === "priced" ? mark.price * sharesPerContract * group.contracts : null;
        const unrealized = liability === null ? null : group.netCredit - liability;
        if (liability !== null && unrealized !== null) {
          markedOptionLiability += liability;
          pricedUnrealized += unrealized;
        }
        return { ...group, mark, liability, unrealized };
      });
    return {
      symbol: book.symbol, stock, options, shares: book.shares, reservedShares: book.coveredShares,
      freeShares: book.shares - book.coveredShares, grossPutCollateral: book.grossPutCollateral,
      putCollateralByExpiry: Array.from(collateralByExpiry, ([expiry, grossCollateral]) => ({ expiry, grossCollateral })),
    };
  });

  const complete = coverage.missing === 0 && coverage.stale === 0;
  return { ok: true as const, value: {
    asOf, maxAgeSeconds: policy.maxAgeSeconds, symbols, coverage, complete,
    // Components marked "priced" intentionally exclude missing and stale positions.
    pricedUnrealized, markedStockValue, markedOptionLiability,
    realizedNet: snapshot.totals.realizedNet, cashFlow: snapshot.totals.cashFlow,
    grossPutCollateral: snapshot.totals.grossPutCollateral,
    totalUnrealized: complete ? pricedUnrealized : null,
    totalProfitLoss: complete ? snapshot.totals.realizedNet + pricedUnrealized : null,
  } };
}
