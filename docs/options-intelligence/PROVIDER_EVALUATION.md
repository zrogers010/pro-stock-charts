# Options Data Provider Evaluation

Status: discovery memo, not a purchase recommendation  
Reviewed: 2026-12-26  
This is not legal advice. Public vendor pages can change. Written terms and a
quote are required before any live options display.

## Decision gate

No live options chain, screener, or “try on symbol” quote bridge may ship until
the owner approves:

1. A vendor whose written terms allow the intended public or subscriber display
2. OPRA/exchange obligations for that display model
3. A monthly cost ceiling
4. Delayed vs end-of-day vs real-time service level
5. Caching, retention, derived-metric, and attribution rules

Until then, Milestone 1 ships manual calculators and labeled hypothetical
examples only.

## Current provider: Yahoo Finance via `yahoo-finance2`

The live site already uses Yahoo Finance for quotes, charts, search, and news.
`yahoo-finance2` also exposes `yahooFinance.options()`.

Findings:

- Yahoo does not offer a public commercial Yahoo Finance API for this use.
- Yahoo Terms of Service restrict automated collection and commercial reuse
  without permission, and Yahoo Finance materials are not licensed here for
  redistribution.
- Convenience, delay, or an unofficial client library is not a display license.
- Yahoo options must not be used for public chains, screeners, demos presented
  as market data, or CI fixtures captured from the live feed.

The existing Yahoo equity integration is a separate, pre-existing commercial
rights question. It is out of scope for Milestone 1, but it should be reviewed
before the product is treated as a paid research business.

## Candidates compared

Public pages reviewed on 2026-12-26. Prices are planning figures only.

| Candidate | Commercial public display | Options coverage relevant to MVP | Indicative cost | Fit |
|---|---|---|---|---|
| Manual calculators + synthetic fixtures | Yes, no market data | None | $0 data cost | **Approved path for Milestone 1** |
| Intrinio Startup + OptionsEdge | Startup plan advertises commercial use and display rights; OptionsEdge is Intrinio-derived, not raw OPRA | Synthetic/derived price, IV, greeks; bid/ask/OI require delayed OPRA add-on | Startup $333/mo introductory, then $666 then $999; delayed OPRA add-on listed at $250/mo plus possible $650/mo external display fee | Best early candidate **if** derived vs OPRA labeling is acceptable and written terms confirm public display |
| Intrinio 15-minute delayed OPRA | Requires OPRA approval; external display fee published | Bid, ask, last, volume, OI, IV, greeks | Add-on plus OPRA display fee | Better chain fidelity; more paperwork |
| Massive (formerly Polygon.io) Options Business | Individual plans are non-professional only; business plan is the commercial path | Full US options; base business plan is FMV/EOD-oriented; delayed NBBO quotes are an expansion | Options Business reported around $1,999/mo, or $1,599/mo annual; Full Market Delayed expansion $499/mo | Strong API, expensive for a calculator-stage product |
| ThetaData commercial | Retail plans are individual; commercial license required to redistribute | Broad US options, history, greeks | Commercial options $1,600/mo annual; startup pricing advertised from about $500/mo | Strong history for later backtests; confirm delayed redistribution terms |
| Tradier | Brokerage market data, not a standalone vendor product | Chains available to Tradier account holders | Not a data license | **Not viable** for a public research site |
| Yahoo Finance unofficial endpoints | No commercial license identified | Technical chain access exists | $0, unlicensed | **Rejected** |

OPRA notes from public fee commentary, to be confirmed against the current OPRA
schedule:

- Real-time redistribution is the expensive case: vendor fees plus possible
  redistributor and per-user fees.
- Data delayed at least 15 minutes is treated differently from current data, but
  delay is not a blanket exemption. Vendor contracts still control
  redistribution.
- Historical data after the next session open is a different class from same-day
  delayed snapshots.

## Rights questions to get in writing

For any paid candidate:

- Public website display vs logged-in subscriber display
- Derived metrics such as premium/collateral, breakeven, and payoff
- Caching duration and whether CDN caching is allowed
- Retention of snapshots
- Attribution requirements
- Whether bid/ask, last, midpoint, IV, greeks, volume, and open interest are all
  included
- Rate limits, full-chain snapshots, and pagination
- Whether a free public delayed chain is allowed
- User classification and reporting
- Trial keys: evaluation only, not production display

## Cost sketch for later planning

These are not forecasts.

| Stage | Data posture | Planning implication |
|---|---|---|
| Milestone 1 | No options feed | $0 incremental data cost |
| Limited delayed chain, small universe | Commercial delayed or clearly labeled derived data | Low hundreds to low thousands USD/month depending on vendor |
| Public screener over a broad universe | Snapshot/bulk rights, cache, rate limits | Cost and engineering both jump; start with a bounded universe |
| Real-time public display | OPRA current-data redistribution | Likely uneconomic until paid usage exists |
| Historical backtests | Point-in-time licensed history | Separate purchase and model review |

Do not buy a full-market real-time feed to launch calculators.

## Recommendation

1. Ship Milestone 1 with no options market data.
2. Keep Yahoo options unused.
3. If the owner wants a later chain, request written commercial terms from
   Intrinio first because the published startup path is the lowest-cost
   commercial candidate, then compare Massive and ThetaData on delayed quote
   rights, not just headline API access.
4. Prefer delayed or end-of-day display over real-time until unit economics are
   known.
5. Start any future chain with a small supported symbol list, not the full US
   options universe.
