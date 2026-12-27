# Options Intelligence Architecture

This document adapts the product brief to the current ProStockCharts repository.
It is a target architecture, not a claim that these modules already exist.

## Principles

- Keep the existing Next.js 14 App Router application.
- Keep calculations independent of React, Yahoo, and any future vendor SDK.
- Keep provider credentials server-only.
- Do not add a database, queue, or cache service for anonymous calculators.
- Do not call options vendors from client components.
- Never substitute synthetic quotes for missing real fields.
- Never silently switch a public page from real data to demo data.

## Current data path

```text
Browser
  -> Next.js page or /api/* route
    -> lib/stock-data.ts or route-local yahoo-finance2 call
      -> Yahoo Finance
```

Chart UI talks to `/api/chart/[symbol]` through `lib/providers/chart-data-provider.ts`.
That interface is a useful precedent, but it is a browser fetch wrapper, not a
licensed multi-provider market-data layer.

## Milestone 1 architecture: anonymous calculators

No market-data dependency.

```text
Shareable URL query params (inputs only)
  -> calculator client component
    -> lib/options/* pure functions
      -> typed metrics, payoff points, validation errors
        -> result cards, scenario table, accessible payoff graphic
```

Proposed files, following current `lib/` and `components/` conventions:

```text
lib/options/money.ts              decimal/fixed-point helpers and rounding policy
lib/options/validate.ts           finite prices, integer contracts, multiplier checks
lib/options/cash-secured-put.ts
lib/options/covered-call.ts
lib/options/roll.ts
lib/options/collateral.ts
lib/options/payoff.ts
lib/options/share-state.ts        encode/decode non-sensitive calculator inputs
lib/options/*.test.ts
components/options/*              calculator UI, payoff chart, scenario table
app/options/page.tsx
app/options/calculators/page.tsx
app/options/calculators/cash-secured-put/page.tsx
app/options/calculators/covered-call/page.tsx
app/options/calculators/roll/page.tsx
app/options/calculators/position-size/page.tsx
app/methodology/options/page.tsx
```

Precision policy for Milestone 1:

- Parse user input as decimal strings, not binary floats.
- Represent USD prices internally as integer cents, or as a documented decimal helper with explicit scale.
- Keep full precision through the calculation.
- Round only for display, using half-up to cents unless a fixture specifies otherwise.
- Reject non-finite, negative, zero-denominator, non-integer contract counts, and unsupported multipliers.

Default contract assumptions:

- Standard US equity/ETF physically settled contracts
- Multiplier default 100, editable, never silently assumed for unknown contracts
- Fees default to 0 and labeled as an assumption
- Opening credit default is a user-entered hypothetical premium, not a live bid

## Later architecture: provider-neutral options data

Only after written commercial rights and a budget exist.

```text
Approved vendor or isolated demo fixture
  -> server-only adapter + capability/entitlement check
    -> normalized snapshot with provenance
      -> bounded cache permitted by license
        -> lib/options analytics
          -> typed route handlers
            -> chain / screener UI
```

Conceptual provider contract, adapted to current TypeScript:

```ts
type DataStatus =
  | "realtime"
  | "delayed"
  | "end_of_day"
  | "indicative"
  | "demo"
  | "unavailable";

type Provenance = {
  providerId: string;
  observedAt: string | null;
  ingestedAt: string;
  sessionDate?: string;
  status: DataStatus;
  qualityFlags: string[];
};

interface OptionsDataProvider {
  getReferenceContracts(query: ContractQuery): Promise<ContractPage>;
  getChainSnapshot(query: ChainQuery): Promise<ChainSnapshot>;
  getUnderlyingSnapshot(query: QuoteQuery): Promise<UnderlyingSnapshot>;
}
```

Normalization requirements:

- Canonical underlying symbol and stable contract identifier
- Nullable bid/ask/last/IV/greeks/OI/volume
- Multiplier, deliverable, exercise style, settlement type
- Separate underlying timestamp and option quote timestamp
- Explicit unsupported-contract rejection for adjusted or nonstandard deliverables

Demo rules:

- Demo fixtures live in a separate namespace and UI label.
- Production research pages show unavailable/stale states rather than demo quotes.
- Tests use synthetic fixtures only.

## Persistence

Milestone 1: none.

Later, only when a milestone needs it:

- users/entitlements
- watchlists / saved screens
- journal events / derived positions
- alert rules
- optional snapshot cache if the license allows retention

Anonymous calculators must not create user records.

## API surface

Milestone 1: no options API is required. Client-side pure math is enough if the
same tested module is shared.

Later, adapt to current route-handler style:

- `GET /api/options/expirations?symbol=`
- `GET /api/options/chain?symbol=&expiry=`
- `POST /api/options/screen` with a bounded validated filter schema

Private endpoints wait for auth.

## UI integration

- Add `/options` as a first-class hub.
- Keep `/stock/[symbol]` canonical.
- Add a stock-page link to the matching calculator, and later to `/options/chain/[symbol]` only when a licensed or clearly labeled demo chain exists.
- Reuse header/footer/disclaimer patterns.
- Add one desktop nav item, `Options`. Do not add every calculator to the header.
- Provide a mobile path through footer, tools, and the options hub because header nav is hidden below `lg`.

## What not to build yet

- Live Yahoo option chains
- Screeners
- Auth, billing, journal, alerts
- Historical backtests
- Brokerage connectivity
- A separate options microservice
