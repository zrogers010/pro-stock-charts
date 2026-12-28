# Options journal accounting foundation

The Milestone 4 journal starts as pure accounting code, not a released journal.
It does not add a page, database, account system, quotes, telemetry, or any
collection of trading information. Tests use fictional events.

[Correction batches](OPTIONS_JOURNAL_CORRECTIONS.md) preserve immutable
originals and derive a corrected accounting view. They are also internal code,
with no persistence or user-facing correction workflow.

## Supported event stream

`lib/options/journal/ledger.ts` replays version 1 events for one journal scope.
Append them in effective UTC timestamp order; events at the same timestamp are
applied in the supplied order. Prices, fees, and cash amounts enter as USD
decimal strings, and share and contract counts enter as positive integers.
`lib/options/journal/events.ts` validates and normalizes the accounting fields.
A retry with the same event ID and equivalent normalized data is a no-op;
conflicting IDs, other journal IDs and invalid events fail the entire replay.
The journal ID check prevents accidental mixing but is not authorization.

- Stocks: manual purchases and sales using FIFO cost; recorded cash dividends
  and standalone fees are separate from trading P/L.
- Short options: one lot per opening event; explicit partial or full close,
  expiry, assignment, or a two-leg roll. A roll references an open lot, closes
  the requested quantity and opens the same quantity of a different contract on
  the same symbol and side. The roll event ID identifies the replacement lot.
- Contracts: standard 100-share US equity and ETF delivery only, explicitly
  asserted in the input. No adjusted terms, cash settlement, or quantity inferred
  from a ticker. A covered call must have sufficient uncommitted shares for its
  symbol, and a sale cannot consume reserved shares. Gross strike collateral
  is a modeled obligation, not a check of funded cash or broker buying power.
- Exercise and settlement: the journal records the manually supplied outcome;
  it does not infer assignment or expiration from prices or an exchange calendar.
  Put assignment buys shares at strike; call assignment sells covered shares at
  strike. Assignment fees enter stock acquisition cost or net sale proceeds.

## Reconciliation conventions

Option opening premium enters cash flow once. Net opening credit becomes
realized option P/L proportionally as contracts close, expire, or are assigned,
less any option closing costs. For a roll the replacement credit remains open.
Stock purchase and assignment costs include fees. Stock sales realize net
proceeds less FIFO cost. For partial settlement, cumulative allocation preserves
every $0.0001 tick instead of rounding each fraction independently. These are
economic research conventions, not tax or broker accounting.

For example, one put nets $39 on entry, assignment buys 100 shares for $2,005
including the fee, a covered call then nets $59, and assignment sells the
shares for $2,195 after fees. Cash flow and final realized P/L both equal
$288; realized option P/L is $98, realized stock P/L is $190, and nothing
remains open. The journal includes fixtures for partial closes, rolls, FIFO
cost, duplicate attempts and share reservations.

## Manual valuation

`lib/options/journal/valuation.ts` values a replayed snapshot with one explicit
USD mark per stock symbol or standard option contract. A mark supplies a price
per share and an effective UTC timestamp. The caller provides the valuation
time and acceptable mark age, with no default "freshness" promise. The engine
rejects future marks, conflicting marks on the same exposure, and valuations
earlier than the journal's most recent event.

A missing or stale mark leaves the affected value and unrealized P/L unknown.
An observed zero is a price, not missing data. The priced subtotals are
available for review but total unrealized and total economic P/L are unknown
until all open exposures have usable marks. With complete coverage, total
economic P/L equals realized net P/L plus unrealized P/L, or equivalently,
journal cash flow plus marked stock value less marked option liability.
Gross put collateral by symbol and expiration and reserved/free shares do not
depend on marks. Open positions are not automatically expired or repriced.

## Before turning on a private journal

1. Select authentication and persistence. Derive journal scope from the verified
   account, isolate every read and write, prevent telemetry from collecting
   positions, and implement transactional append, export and deletion.
2. Design audited corrections before accepting real history. This version
   does not reverse or edit prior events; rejected input never returns partial
   state. Persistent idempotency, append constraints, cross-user access tests,
   imports and alerts belong to later slices. No accounts or external services
   are needed to verify this engine.
