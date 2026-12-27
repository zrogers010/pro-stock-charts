# Milestone 1 Plan: Options Hub and Manual Calculators

Status: proposed, awaiting owner approval  
Depends on: Milestone 0 review  
Data dependency: none  
Auth dependency: none

## Goal

Ship a polished, indexable, anonymous Options Intelligence release that helps a
visitor calculate cash-secured put and covered-call capital, breakeven, and
expiration scenarios from hypothetical inputs.

Prefer a finished calculator release over scaffolding unfinished chain or
screener pages.

## In scope

- `/options` landing page
- `/options/calculators`
- `/options/calculators/cash-secured-put`
- `/options/calculators/covered-call`
- `/options/calculators/roll`
- `/options/calculators/position-size`
- `/methodology/options`
- Shared pure analytics library and golden tests
- Header/footer/tools/homepage entry points
- Stock-page links to the relevant calculators
- Sitemap, metadata, smoke checks, and methodology copy
- Optional analytics events only if the owner wants them in this release

## Out of scope

- Live or delayed option chains
- Yahoo options
- Screeners
- Wheel simulator, journal, portfolio, alerts
- Auth, billing, pricing page
- Historical backtests
- Brokerage connectivity
- Annualized yield as a default metric
- Framework upgrades, database, Redis, production deploy

## UX structure

`/options`:

- H1: Options Intelligence
- Short description: research cash-secured puts, covered calls, and related
  capital/risk math
- Strategy cards linking to calculators
- Links to methodology and data disclaimer
- Explicit note that examples are hypothetical and no live option quotes are shown
- Risk context: assignment, opportunity cost, liquidity, and fees can change results

Calculator pages follow the existing tools template:

- educational intro
- labeled hypothetical defaults using the brief fixtures
- inputs for prices, premium, multiplier, contracts, fees, and days to expiration
- result cards for collateral/shares, premium, ratio, breakeven, max profit/loss
- expiration scenario table
- accessible payoff graphic plus the same numbers in a table
- share link containing only input state
- methodology and not-advice disclaimer

Stock pages:

- For equity/ETF symbols, add links to cash-secured put and covered-call
  calculators.
- Do not add a chain link until Milestone 2 is unblocked.
- Do not prefill live option premiums.

## PR breakdown

Keep each PR independently deployable.

### PR 1 — domain math and fixtures

Files:

- `lib/options/money.ts`
- `lib/options/validate.ts`
- `lib/options/cash-secured-put.ts`
- `lib/options/covered-call.ts`
- `lib/options/roll.ts`
- `lib/options/collateral.ts`
- `lib/options/payoff.ts`
- matching `*.test.ts`

Acceptance:

- Brief fixtures pass exactly
- Invalid inputs return typed errors
- No NaN/Infinity
- No UI routes required yet

Risk: low, no public behavior change  
Estimate: 1–2 days

### PR 2 — hub, put calculator, call calculator, methodology

Files:

- `app/options/page.tsx`
- `app/options/calculators/page.tsx`
- `app/options/calculators/cash-secured-put/page.tsx`
- `app/options/calculators/covered-call/page.tsx`
- `app/methodology/options/page.tsx`
- `components/options/*`
- `lib/options/share-state.ts`
- `app/sitemap.ts`, `scripts/check-seo.mjs`, `scripts/smoke-production.mjs`
- `components/Header.tsx`, `components/Footer.tsx`

Acceptance:

- Anonymous usage works
- Fixture defaults reproduce documented results
- Pages are responsive and keyboard accessible
- Canonical metadata and sitemap entries exist
- Existing homepage and stock pages still pass smoke checks

Risk: medium, new public IA  
Estimate: 3–4 days

### PR 3 — roll, collateral sizing, cross-links, analytics optional

Files:

- remaining calculator routes
- `lib/tools.ts` or a dedicated `lib/options/nav.ts`
- `app/stock/[symbol]/StockView.tsx` contextual links
- `app/page.tsx` and `/tools` entry points if approved
- optional `lib/analytics.ts` events with no position-size or account values

Acceptance:

- Roll fixture passes in the UI
- Share links contain no PII
- Stock pages still render disclosures and charts
- Methodology matches implemented formulas

Risk: medium, touches stock page  
Estimate: 2–3 days

Total Milestone 1 estimate: about 6–9 engineering days after approval.

## Preview and rollback

- Use local production build + `smoke:prod` as the merge gate, matching current
  release practice.
- No preview environment is documented; do not assume one exists.
- Rollback is revert of the Milestone 1 PR(s). No migrations.
- Do not deploy to production without owner approval.

## Release checklist

- [ ] Golden fixtures pass
- [ ] Existing 112 tests still pass
- [ ] `typecheck`, `seo:check`, `build`, `smoke:prod` pass
- [ ] Homepage, `/stock/AAPL`, existing calculators, and disclosures unchanged except approved links
- [ ] No secrets, vendor keys, or live option quotes
- [ ] Hypothetical defaults labeled
- [ ] No annualized yield, best-trade score, or advice language
- [ ] Mobile calculator layout usable
- [ ] Docs and decision log updated

## Recommended first implementation task after approval

Implement PR 1 only: `lib/options` money, validation, cash-secured put,
covered call, roll, collateral, payoff, and golden tests. Do not start UI until
the fixtures pass.
