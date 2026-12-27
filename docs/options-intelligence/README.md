# Options Intelligence

Milestone 0 discovery record for evolving ProStockCharts into a financial
research platform with Options Intelligence as the flagship product.

This folder is the persistent project record. The product specification lives in
[`../PROSTOCKCHARTS_OPTIONS_INTELLIGENCE_BUILD_BRIEF.md`](../PROSTOCKCHARTS_OPTIONS_INTELLIGENCE_BUILD_BRIEF.md).
Existing application code remains the source of truth for implementation.

## Status

| Milestone | Status | Notes |
|---|---|---|
| 0 — Discovery and foundations | Complete, awaiting owner review | Baseline recorded 2026-12-26 |
| 1 — Options hub + manual calculators | Proposed, not started | Requires owner approval |
| 2 — Normalized options chain | Blocked on data rights and budget | Do not start from Yahoo |
| 3 — P0 screeners | Not started | Depends on Milestone 2 |
| 4 — Wheel, journal, saved research | Not started | Requires auth decision |
| 5 — Monetization and stock/ETF expansion | Not started | Requires pricing and data-cost approval |
| 6 — Validated backtests | Not started | Requires licensed point-in-time history |

## Documents

- [Baseline audit](./BASELINE.md) — current architecture, routes, tests, live site, gaps
- [Architecture](./ARCHITECTURE.md) — reuse plan for calculators now and provider-neutral data later
- [Provider evaluation](./PROVIDER_EVALUATION.md) — licensing, cost, and rights questions
- [Methodology and tests](./METHODOLOGY_AND_TESTS.md) — formulas, fixtures, release checks
- [Milestone 1 plan](./MILESTONE_1_PLAN.md) — first public release, PRs, acceptance criteria
- [Decision log](./DECISION_LOG.md) — owner decisions, safe defaults, open questions

## Operating constraints

- Incremental enhancement of the existing Next.js app. No rewrite.
- Preserve canonical routes, visual language, disclosures, and working features.
- Milestone 1 uses manual inputs and labeled hypothetical examples only.
- No paid data purchase, production deploy, brokerage execution, or credential exposure without explicit owner approval.
- Yahoo Finance options endpoints are technically available in `yahoo-finance2` and are not an approved commercial data source.
