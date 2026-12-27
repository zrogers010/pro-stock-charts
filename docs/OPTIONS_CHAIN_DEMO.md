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
  This is an in-page analysis, not a link that pre-fills the public manual
  calculators or implies a quote is executable.
- `npm test` covers malformed snapshots, contract collisions, precision,
  timestamp and spread boundaries, and payoff reconciliation.
  `npm run build && npm run smoke:prod` checks the same standalone build
  with the flag off and on, including default 404, non-indexing, and the fixture.

## Before connecting a real provider

Approve a data budget, service level (end of day, delayed, or real-time), and
written rights for the intended display, caching, retention, derived metrics
and attribution, including applicable exchange obligations. Confirm sample
contract and quote data before implementation of a real chain. A future adapter
must separately define session/freshness policies, supported instruments,
request and cache limits, and provider failure behavior. It must not fall back
to demo values. No additional service or data purchase is required for this
preview.
