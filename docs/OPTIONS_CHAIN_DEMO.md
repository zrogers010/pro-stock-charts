# Options Chain Demo

The first Milestone 2 slice is an isolated, fixture-only preview. It does not
add a market-data feed, a public options API, or a fallback for real symbols.
`DEMO-ONLY` is fictional. Its contracts, prices, timestamps, volumes and open
interest are hand-authored rather than copied from a vendor. The same fixture
also powers the first Milestone 3 screening and comparison flows.

## Local preview

Run `OPTIONS_CHAIN_DEMO=1 npm run dev -- --hostname 127.0.0.1`, then visit
`http://127.0.0.1:3000/options/demo/chain`. The chain, handoff and screener
respond with 404 unless the flag is exactly `1`. They are not linked from
public navigation and are excluded from the sitemap. They set `noindex,
nofollow` when enabled; the flag is not access control. Leave it unset
outside approved previews.

Select a row with an eligible quote and choose **Open in editable demo
calculator**. The resulting page stays under `/options/demo/chain/` and shows
the original fictional contract, snapshot, bid, and time separately from the
editable scenario. Reset restores the fixture inputs.

Use **Compare two demo expirations** to compare fictional puts or covered
calls at the same strike. The two contracts must be eligible in the same
snapshot; the comparison does not use any of the chain’s rejected or
unsupported quotes. Enter one hypothetical stock price to see each
contract’s separate P/L and modeled assignment at its own expiration, along
with premium, collateral or shares, and breakeven. This is not a roll or a
combined position, and it does not rank the expirations. Scenario edits stay
on the page unless you open a shareable comparison; that link contains only
the chosen strategy and fictional stock price.

Use **Open the synthetic screener** to filter by strategy, expiration, volume,
open interest and spread. Missing liquidity observations are allowed unless
the corresponding filter is applied; zero is an observed value, not a missing
field. The screener reports exclusions, counts missing data and leaves earnings
and dividends unknown. Results are ordered by expiration and strike, not
scored. Open a row to inspect it in the demo calculator, or follow the
comparison link to the selected strategy’s example. Use the applied filter
URL to share the screen; it contains no account or holdings information.

## How it works

- `lib/providers/options-demo-provider.ts` supplies a bounded synthetic
  snapshot without credentials, network requests or a background job.
- `lib/options/chain.ts` validates version, instrument, contract terms, UTC
  timestamps, and nullable data. Malformed or ambiguous contract identities
  are excluded and counted. Unsupported, stale, unaligned, crossed, wide and
  incomplete quotes stay visible with reason labels but cannot drive payoff.
  A zero bid is distinct from an absent bid. Volume is a snapshot count and
  open interest has its own date.
- The preview checks the option and underlying prices against the **fixed
  fixture time**: up to 60 seconds old, within 30 seconds of each other and
  (for the option) with a spread at most 25% of midpoint. These are demo
  thresholds, not a market calendar or a policy for live, delayed or EOD data.
- `lib/options/demo-payoff.ts` uses the existing expiration-payoff engine to
  model one fictional standard contract at its illustrative bid, with zero fees.
  The selected contract ID and snapshot time remain visible with the results.
  The editable calculator is gated by the same preview flag. Its path binds
  to the exact snapshot and contract IDs; a missing snapshot, unknown contract,
  or ineligible quote returns 404. Calendar days count from the synthetic session
  date to expiration and do not affect P/L. The covered-call example uses 100
  fictional shares. Shared links keep the demo path and omit share counts.
  No public manual calculator is prefilled and no price is executable.
- `lib/options/demo-screen.ts` screens the normalized bounded fixture and
  paginates at 10 contracts. It uses the calculator engine for one-contract
  stress P/L at a 20% drawdown from the fixture’s reference price, truncating
  the scenario price to four decimals.
- `npm test` covers malformed snapshots, contract collisions, precision,
  timestamp and spread boundaries, payoff reconciliation, and handoff/share
  validation. The comparison also tests matched terms, excluded contracts,
  fractional prices, and independent put and call outcomes. Screen tests
  reconcile rejected quotes, missing liquidity, filter boundaries, and pages.
  `npm run build && npm run smoke:prod` checks the same standalone build
  with the flag off and on, including default 404, non-indexing, eligible
  calculator defaults, restored comparisons, screened results, and blocked
  direct links.

## Before connecting a real provider

See the [options data pilot readiness checklist](OPTIONS_DATA_READINESS.md)
for the written rights, budget, sample reconciliation, and release decisions.
No additional service or data purchase is required for this preview.
