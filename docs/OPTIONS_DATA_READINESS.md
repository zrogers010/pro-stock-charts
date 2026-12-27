# Options data pilot readiness

Status: provider and budget not approved. The manual tools and opt-in
[synthetic preview](OPTIONS_CHAIN_DEMO.md) do not require market data and
should keep working with no provider configured.

## Recommended first pilot

Evaluate **end-of-day snapshots** for a small allowlist of US equities and
ETFs. The goal is to verify the chain-to-calculator workflow with observed
quotes, not to support intraday monitoring or executable pricing. Ask for
options closing bid/ask and an authorized underlying reference at a compatible
session cutoff. If an EOD package only supplies trades, OHLC or a derived mark,
it does not meet the quote-driven payoff requirements. If paired EOD data is
unavailable, compare 15-minute delayed quotes before deciding whether to expand
scope. Do not select real-time data for this pilot.

### Public vendor evidence

These are candidates for written quotes and product samples, not approvals or
claims about our redistribution rights.

- **Intrinio:** The [EOD chain specification](https://docs.intrinio.com/documentation/web_api/get_options_chain_eod_v2)
  documents closing bid and ask by symbol, expiration and session date.
  Confirm the measurement cutoff, a matching equity/ETF reference, and public
  display rights for that package. Its [delayed OPRA product](https://intrinio.com/options/options-15-minutes-delayed)
  lists bid, ask and timestamps, and lists separate external-display fees.
  [OptionsEdge](https://intrinio.com/options/optionsedge) provides a derived
  price, not separate bid/ask or open interest. It is not a substitute for the
  observed-quote pilot.
- **Massive:** [Options Business](https://massive.com/business-options) describes
  EOD trades and quotes and a separate Full Market Delayed expansion. Ask
  how to get a bounded per-symbol closing snapshot without processing the
  entire quote tape. Its [redistribution guidance](https://massive.com/knowledge-base/article/how-can-i-redistribute-massives-market-data)
  distinguishes commercial from individual plans and calls out derived data
  as a separate rights question.
- **Theta Data:** Its [commercial offering](https://thetadata.net/commercial-use)
  lists OPRA NBBO, EOD granularity, and a separate stock data product. Request
  a matched stock/options EOD package and written terms for anonymous display,
  including any minimum term or startup-price expiry.

OPRA's [vendor overview](https://www.opraplan.com/) distinguishes delayed
usage/device fees from redistribution and describes a Vendor Agreement and
Exhibit A for applicable redistribution. Ask the vendor and OPRA which
agreements, fees and reporting apply to our website; confirm against the
[current official documents](https://www.opraplan.com/document-library).
An API key, trial, delayed price, or access to existing Yahoo stock data does
not establish display or redistribution rights.

## Request for written terms and a sample

Describe the proposed use as an anonymous, public research site showing
closing options quotes and matching underlying prices on selected tickers,
with educational premium, collateral, and expiration-payoff calculations.
Request answers to the following before integration:

1. **Rights:** May the site display option bid/ask, timestamps, contract terms,
   open interest, and the underlying reference to anonymous visitors? May it
   show derived metrics or pass inputs to a calculator? Specify what can enter
   responses, shared URLs and screenshots, what can be cached or retained
   (including CDN rules and purge timing), and any attribution or reporting.
2. **All-in cost:** Quote the options and underlying packages, minimum
   commitments, price after introductory terms, quotas and overages, and all
   exchange, redistribution, or reporting charges. Identify which party
   signs agreements, pays each charge, and handles reporting. Ask whether
   the price changes at 100, 1,000 or 10,000 monthly active viewers.
3. **Dataset:** Provide an approved sample for an equity and an ETF, plus
   contract reference records covering a standard and an adjusted contract.
   Ask for source and quote/collection timestamps, exchange sessions and
   cutoffs, expiration, exercise/settlement, deliverables, option bid/ask,
   volume, and the open-interest observation date. Ask for holiday and
   early-close handling, correction rules, coverage, pagination and quotas.
   Use approved samples only in the permitted environment; CI stays synthetic.

## Implementation and acceptance, after approval

1. **Reconcile the sample.** Compare symbol, expiry, strike, multiplier,
   deliverable, period and bid/ask with permitted independent reference data.
   Document discrepancies before enabling payoff. Show absent fields as
   unavailable, and fail closed for unknown or nonstandard terms; do not
   infer a 100-share contract from its ticker. A close trade or derived mark
   must never be treated as a bid.
2. **Define timestamp policy for the licensed service.** EOD usability depends
   on the expected completed exchange session, publishing schedule and
   paired options/underlying cutoffs. Delayed usability depends on both
   the promised delay and excess age of the observation. Document how holidays,
   early closes, corrections, and out-of-sync observations are handled.
   Distinguish source data timestamps from collection time and open-interest
   date. The demo's fixed freshness thresholds are not production defaults.
3. **Bound requests and storage.** Start with one symbol in a private preview,
   then at most three allowlisted symbols and two supported expirations each
   for the proposed pilot. Validate requests server-side, set timeouts and
   bounded retries, and enforce limits on page count, request rate and
   concurrency. Measure vendor calls per refresh and set a cap from the signed
   quota before rollout. Cache only as permitted, keyed by source, visibility,
   symbol, expiry and observation period. Unplanned traffic must not issue
   unbounded upstream calls or incur overage. For a planning baseline, two
   chain requests, one expiration lookup and one underlying request per symbol
   would mean 12 calls per refresh. Across 22 sessions that is 264 calls at
   one refresh per session, or 6,864 calls at 26 refreshes per session.
   These examples exclude pagination, retries, corrections and after-hours
   processing; actual budgeting must use measured endpoint charges.
4. **Integrate without mixing sources.** Add a server-only adapter under
   `lib/providers/` and production normalization alongside `lib/options/`.
   Keep the licensed `/options/chain/[symbol]` path separate from `/options/demo/`.
   Keep caches and frontend payloads free of credentials and raw vendor
   responses. Label source, timing, omissions and failure states in the UI;
   never return demo data when a real feed fails. Only enable the calculator
   bridge if the quote is eligible and any transfer is permitted.
5. **Preview and release separately.** Test provider failure and throttling,
   cache hits and expiry, closed sessions, partial or conflicting quotes,
   blocked symbols/contracts, and the no-provider configuration. Verify the
   pathway to turn the licensed route off without disabling the calculators
   or the demo. Review display, billing bounds, monitoring and rollback before
   asking for separate production deployment approval.

Owner decisions: authorize a no-commitment request for written terms, choose
EOD or delayed for the pilot, and set an all-in monthly cap and acceptable
contract term. Provider onboarding and production enablement are separate
decisions; neither is implied by reviewing this checklist.
