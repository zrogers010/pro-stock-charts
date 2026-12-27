# Options Chain Demo

The first Milestone 2 slice is an isolated, fixture-only preview. It does not
add a market-data feed, a public options API, or a fallback for real symbols.
`DEMO-ONLY` is fictional. Its contracts, prices, timestamps, volumes and open
interest are hand-authored rather than copied from a vendor.

## Local preview

Run `OPTIONS_CHAIN_DEMO=1 npm run dev -- --hostname 127.0.0.1`, then visit
`http://127.0.0.1:3000/options/demo/chain`. The server responds with 404 unless
the flag is exactly `1`. The route is not linked from public navigation and
is excluded from the sitemap. When enabled it sets `noindex, nofollow`; the
flag is not access control. Leave it unset outside approved previews.

Select a row with an eligible quote and choose **Open in editable demo
calculator**. The resulting page stays under `/options/demo/chain/` and shows
the original fictional contract, snapshot, bid, and time separately from the
editable scenario. Reset restores the fixture inputs.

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
- `npm test` covers malformed snapshots, contract collisions, precision,
  timestamp and spread boundaries, payoff reconciliation, and handoff/share
  validation.
  `npm run build && npm run smoke:prod` checks the same standalone build
  with the flag off and on, including default 404, non-indexing, eligible
  calculator defaults, and blocked direct links.

## Before connecting a real provider

Approve a data budget, service level (end of day, delayed, or real-time), and
written rights for the intended display, caching, retention, derived metrics
and attribution, including applicable exchange obligations. Confirm sample
contract and quote data before implementation of a real chain. A future adapter
must separately define session/freshness policies, supported instruments,
request and cache limits, and provider failure behavior. It must not fall back
to demo values. No additional service or data purchase is required for this
preview.
