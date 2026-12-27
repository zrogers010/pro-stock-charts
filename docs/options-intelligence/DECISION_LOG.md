# Options Intelligence Decision Log

Record decisions here as the owner approves or rejects them. Until a decision is
recorded, use the safe default.

## Proposed defaults pending review

| ID | Topic | Safe default | Needs owner approval |
|---|---|---|---|
| D1 | First public release | Calculator-only Milestone 1, no live options data | Yes, to start implementation |
| D2 | Brand label | `Options Intelligence` | Yes, if a different nav label is preferred |
| D3 | Canonical stock URLs | Keep `/stock/[SYMBOL]` | Already the documented SEO rule |
| D4 | Options data vendor | None for Milestone 1 | Yes, before any chain work |
| D5 | Yahoo options | Do not use | Yes, only if written Yahoo permission appears |
| D6 | Data cost ceiling | $0 until a chain milestone | Yes, before vendor outreach spend or purchase |
| D7 | Delay vs real-time | Prefer delayed or EOD later; no real-time public feed now | Yes |
| D8 | Auth and billing | Defer | Yes, before Milestone 4/5 |
| D9 | Analytics events | Optional; no calculator input values, positions, or account data | Yes, if events should ship in Milestone 1 |
| D10 | Annualized premium ratio | Hidden at launch | Yes, if it should appear as an advanced labeled field |
| D11 | Next.js upgrade | Defer; do not mix with Milestone 1 | Yes, as a separate security project |
| D12 | Production deploy | Do not deploy from this work without approval | Yes |
| D13 | Legal/compliance review | Treat as a launch gate before live options data or paid tiers | Yes |
| D14 | CI tests | Recommend adding `npm test` and `typecheck` to Build | Yes, small workflow change |

## Open questions for the owner

1. Approve Milestone 1 calculator-only implementation?
2. Confirm the public label `Options Intelligence`.
3. What monthly data-cost ceiling should later vendor conversations respect?
4. Is delayed public display acceptable for a future chain, or is end-of-day enough at first?
5. Should Milestone 1 include GA events such as `options_calculator_complete`?
6. Should CI start running unit tests and typecheck in the same milestone?
7. Who will review customer-facing risk disclosures and the investment-advice boundary?
8. After P0 screening, should the next retention bet be the wheel journal or ETF overlap? This can wait for usage data.

## Decisions recorded

| Date | ID | Decision | Notes |
|---|---|---|---|
| 2026-12-26 | M0 | Discovery completed against `c3d7b84` | Implementation of Milestone 1 has not started |
