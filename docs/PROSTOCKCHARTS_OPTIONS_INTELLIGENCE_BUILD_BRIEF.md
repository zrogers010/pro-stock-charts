# ProStockCharts — Options Selling Intelligence & Financial Research Platform

**Product, architecture, engineering, growth and execution brief for Cursor**  
**Project:** ProStockCharts / prostockcharts.com  
**Repository:** zrogers010/pro-stock-charts  
**Brief date:** December 26, 2026  
**Status:** Proposed roadmap; implementation requires repository discovery and approval gates.

## 0. Instructions to the coding agent

You are working inside the existing ProStockCharts repository in Cursor. Act as a senior product engineer, quantitative options analyst, full-stack architect, security engineer and product-minded technical lead. Your assignment is to evolve the existing product into a high-quality, commercially sustainable financial research platform with a flagship options-selling intelligence product.

This is an **incremental enhancement**, not a greenfield rewrite. Read the actual codebase, repository instructions, architecture, deployment configuration, existing docs, feature flags and current branch before proposing changes. Existing source code is authoritative for implementation details. The roadmap is a product specification, not a claim that a described module already exists.

### Operating rules

1. Start with Milestone 0 (discovery) and present a short evidence-backed implementation plan. Include the current baseline, gaps, risks, files to change, smallest viable release and objective acceptance tests. Do not start all milestones at once.
2. Preserve established framework, visual language, routes, authentication, hosting, tests, data adapters, and reusable chart components where practical. The repository previously appeared to use Next.js / TypeScript and a quote adapter, but verify the current stack and provider contracts instead of assuming.
3. Do not replace an existing working product, remove unrelated features, or break inbound URLs. No framework upgrades, database migrations, billing setup, production access or rewriting deployment architecture without a reason, a rollback path and owner approval.
4. Keep calculations separate from presentation and provider integration. Use strongly typed contracts, pure financial math, deterministic fixtures and thoroughly tested domain logic. Never use an LLM as the authoritative source of numerical calculations.
5. Make every milestone independently deployable, with feature flags for external dependencies and incomplete functionality. Avoid giant PRs.
6. **Never access, print, paste, commit or share secret values.** Use named environment variables, an ignored local environment file, a secret manager and a sanitized .env.example. Redact request URLs, headers and logs. Do not read secrets merely to inspect what they contain; verify presence without showing values. No keys, tokens, credentials, session data or private employer materials in prompts, screenshots, documentation, fixtures or git history.
7. Do not purchase data, enable paid services, use a real brokerage account, place orders, deploy to production, auto-merge, alter DNS or change live billing without explicit owner approval. Use local and preview environments first. Stop if credentials, permissions or vendor rights are missing.
8. All work is personal and independent of the owner's employer. Use only authorized public/commercial data and owner-approved project resources. Do not incorporate nonpublic institutional research or imply endorsement by an employer, regulator, broker or exchange.
9. Do not build or market an automated trading service, managed account, “guaranteed income” system or personalized investment advisory service as part of this roadmap. This is research, education, analytics and position tracking. Legal/compliance questions and options market-data entitlements are launch gates.
10. At the end of each milestone, report: what shipped, files affected, test/build results, screenshots of public UI (no secrets), known limitations, data source/rights status, migration/rollback instructions and next milestone recommendation. Maintain the project roadmap and decision log.

If delegation is available and approved, use no more than two bounded workers concurrently: one domain/data worker and one product/UI worker, with distinct file ownership. The primary agent is responsible for integration, quantitative validation and release readiness. Otherwise execute sequentially. Do not create persistent agents or add orchestration overhead.

## 1. Product vision

Make **ProStockCharts the best place for self-directed investors to research stocks, ETFs and option-selling strategies with high-quality charts, transparent data and rigorous risk analytics.**

The existing stock research experience is the foundation. The new flagship product is **Options Intelligence**, focusing on traders who write cash-secured puts, covered calls and use the wheel strategy. Later, broaden to defined-risk spreads, portfolio analytics, ETF intelligence and other market research tools if usage supports it.

Positioning:

> Find and compare option-selling opportunities, understand the capital and downside risk, and track the complete lifecycle of your positions — all in one research workspace.

This is not a signal feed promising profits. It is a decision-support workbench. Differentiate with transparent, reproducible calculations, data provenance, liquidity-aware research, multi-position capital management and lifecycle tracking rather than simply sorting by highest headline yield.

### Core customer segments

- Self-directed retail traders researching cash-secured puts and covered calls.
- Stockholders comparing ways to analyze covered-call scenarios using shares already owned.
- Wheel-strategy traders managing repeated open, close, roll, assignment and stock events.
- Small-account traders who need to understand collateral requirements and avoid overlapping cash commitments.
- Intermediate traders who want transparent metrics, saved screeners and research without a complicated professional terminal.
- Later: serious systematic researchers who need defensible historical options studies.

### Strategic outcome

- Acquire users through free, genuinely useful tools, indexed stock/ETF pages and educational explainers.
- Convert repeat users through saved research, watchlists, alerts, position tracking and richer analytics.
- Build a reusable financial data and quantitative engine that can support additional products.
- Make architecture portable enough that Options Intelligence could become a separate product later, without fragmenting the brand today.
- Prefer high-trust, differentiated product functionality over generic news aggregation, AI-written filler or mass-produced thin pages.

### Success measures

Instrument metrics before expanding. Proposed 90-day validation targets (hypotheses, not claims or guarantees):

| Funnel | Metric | Proposed early target |
|---|---|---|
| Acquisition | Number of high-quality options pages indexed; organic impressions and click-through | 20–50 genuinely useful pages to begin; measure trends |
| Activation | Visitors who complete a calculator or run a screener | 15% of relevant tool visitors |
| Retention | Activated users who return within 7 days | 20% |
| Intent | Activated users who save a screen/watchlist or join pilot | 5% |
| Paid validation | Paying pilot customers / signed pricing feedback | 10–25 pilot subscribers or constructive interviews |
| Reliability | Valid calculator fixture coverage, successful data refreshes, API failures, staleness | 100% critical math fixtures; SLOs set after provider benchmark |
| Economics | Net revenue, data cost per active user, gross margin | Establish unit economics before scaling coverage |

Targets are illustrative and must be adjusted against the baseline. Do not fake metrics or use traffic forecasts as evidence. Track total users, returning cohorts, cancellations, support issues and actual provider costs.

## 2. Scope and priorities

| Priority | Product surface | Outcome |
|---|---|---|
| P0 | Existing-site audit, baseline, data-provider assessment | Safe architecture and commercially viable data plan |
| P0 | Options hub + free calculators | Public useful release, no live option-chain dependency |
| P0 | Options chain and single-symbol research | Accurate, timestamped contract and underlying data |
| P0 | Cash-secured put and covered call screeners | Filters and transparent risk/capital comparisons |
| P1 | Wheel simulator, journal, rolling and portfolio collateral | Recurring workflows and meaningful differentiation |
| P1 | Watchlists, saved screens, alerts, comparison, accounts | Retention |
| P1 | Stock research improvements, market dashboard, ETF basics | Broaden existing audience without distracting from flagship |
| P2 | Entitlements, paid tier, richer analytics, export | Monetization after data/privacy review |
| P2 | Historical options backtesting and strategy evaluation | Reproducible models, not optimistic hindsight |
| P3 | ETF overlap/holdings, economic data, advanced portfolios | Validate demand; expand sequentially |
| P3 | Credit spreads, sophisticated volatility and 0DTE research | Separate release; higher complexity and rigorous tests |
| Out of scope | Live trading, auto-execution, custody, broker write access, investment recommendations, unlimited naked option screening | No implementation without a new approved project |

### Proposed information architecture

Keep existing canonical routes and navigation. Adapt following paths to current router conventions after discovery (do not create duplicates or silently change existing stock URLs).

```text
/                                 Existing home + contextual entry points
/stocks/...                       Existing individual stock research routes
/markets                          Market overview (later)
/etfs                             ETF hub (later)
/etfs/[symbol]                    ETF research (later)
/options                          Options Intelligence landing
/options/screener                 Unified screener, strategy tabs
/options/cash-secured-puts         Focused workflow + education
/options/covered-calls             Focused workflow + education
/options/wheel                    Wheel workflow + simulator
/options/chain/[symbol]           Single-symbol chain/research
/options/calculators              Tool index
/options/calculators/cash-secured-put
/options/calculators/covered-call
/options/calculators/roll
/options/calculators/position-size
/options/journal                  Private trade lifecycle (P1)
/options/portfolio                Private exposure/collateral dashboard (P1)
/options/backtest                 Research lab (P2, gated)
/watchlists                       Private saved watchlists, reuse existing if present
/pricing                          Only when approved
/data-disclaimer                  Existing data disclosures; expand as needed
/methodology/options              Formulas, assumptions, coverage, limitations
```

Use clear discoverable navigation: Stocks, Markets, ETFs, Options, Tools, Watchlists as appropriate to the actual product. Keep mobile nav practical and avoid excessive top-level tabs. Add context links from stock research to the symbol's options chain and relevant calculators.

## 3. Product experience and design

### 3.1 Design system

- Use the existing ProStockCharts brand, component library, spacing, typography, and dark/light theme. Professional, data-dense but readable; original visual design, not a copy of a proprietary trading platform.
- Strong visual hierarchy: symbol/quote, market/time status, strategy selection, filter panel, results, details. Use meaningful units in column headings and tooltips.
- Desktop: compact results table with pinned key columns if feasible; responsive filter drawer; sticky toolbar. Mobile: essential metrics with expandable detail, accessible filters and no horizontally unusable page. Preserve deep links.
- Distinguish positive/negative/neutral with text/icons as well as color. Keyboard navigation, accessible semantic tables, visible focus, contrast, screen-reader labels, logical tab order. Avoid chart-only information; provide an accessible summary or table.
- Use the existing charting primitives for price history, expiration P/L, volatility and capital at risk as appropriate. Do not falsely interpolate missing historical data. Legends and axes mandatory.
- No decorative filler or AI chat widget just for novelty. Make the page immediately actionable for research.
- Loading, empty, stale, degraded, error, unavailable, market-closed and restricted-data states must be designed explicitly. Preserve user filters and show a retry button where applicable.

### 3.2 Options hub

Primary header: "Options Intelligence" with a concise description. Show strategy cards, quick symbol search, links to calculators and screener, and educational context about risks. Market summary appears only if licensed and sourced. Add a sample research workflow with explicitly labeled fictional examples (not live quotes). Place methodology and data status links in clear view.

### 3.3 Options chain

- Underlying symbol, company, current quote type/time and trading session, expiration selector.
- Put/call table with strike, bid, ask, spread, last trade if available and labeled, implied volatility, Greeks if supplied/validated, open interest, volume, quote timestamp; distinguish open interest date from real-time quote date.
- Link a selected contract to strategy analysis; preserve contract identifier and snapshot timestamp.
- Filter strikes/moneyness, liquidity, expiry, call/put; sort deterministically. Include nonstandard contract label; exclude from MVP calculations if unsupported.
- Show price and timestamp of the underlying separately from option quote timestamps. If they are materially unsynchronized, show a warning or suppress dependent metrics.
- Never imply a last price, midpoint or theoretical mark is executable. Default illustrative opening-credit convention: bid; mid may be offered as an explicit hypothetical price. Reverse the convention appropriately for closing costs.

## 4. Options screening — flagship feature

### 4.1 Research-driven screener

One shared contract engine, strategy-aware UI. Initial default research universe: US-listed standard equity and ETF contracts with physical share delivery, restricted to supported symbols and commercially licensed coverage. Exclude index/cash-settled contracts, futures options, adjusted/complex deliverables, unsupported exercise styles or nonstandard contracts until explicit support is added.

Users choose and save filters:

- Strategy: cash-secured put or covered call. Later defined-risk spreads.
- Underlying: ticker universe, watchlist or eligible holdings; price range (including an optional under-$25 preset), instrument type, sector if sourced.
- Expiration min/max days; starting preset 7–30 calendar days is editable, not a recommendation. Optional shorter/longer presets.
- Strike relative to underlying spot; delta magnitude or IV range when available.
- Bid, minimum premium, spread in dollars and as a percentage of midpoint, minimum volume/open interest, quote age.
- Gross collateral budget, share holdings and available cash, number of contracts.
- Earnings/ex-dividend calendar: include/exclude/only if supported and dates sourced; explicitly identify unknown or unconfirmed dates rather than assuming no event.
- Premium/collateral ratio, breakeven buffer and scenario loss. Optional implied-volatility measures with stated lookback.
- User-controlled sort, pagination, column visibility and compare selected rows. Saved filters later.

Provide optional saved presets such as "small-account research", "short-dated puts", "covered calls on holdings" and "wheel candidates". Expose their exact filters; do not label as recommended, safest or highest expected profits. The customer configures research parameters; output is a comparison, not a trade instruction.

### 4.2 Results table and details

Include appropriate columns per strategy:

| Metric | Meaning |
|---|---|
| Ticker / expiration / strike / contract | Stable identifier and terms |
| Underlying spot, moneyness, DTE | Snapshot context |
| Bid / ask / mark | Timestamped quote; chosen pricing assumption |
| Premium per share / gross contract premium | Not realized income |
| Gross required cash or covered shares | Capital actually allocated to modeled position |
| Premium / collateral ratio | Defined denominator; transparent gross, not projected return |
| Expiration breakeven | Excludes/ includes fees as labeled |
| Breakeven distance | Spot-relative, not probability |
| Max modeled loss and stress scenario loss | Strategy-specific, not a stop-loss estimate |
| Delta, IV, OI and volume | Nullable, timestamped, sourced |
| Spread and liquidity indicators | Distinguish estimates from market quotes |
| Earnings / dividends / risk flags | Known vs unknown; no false assurances |
| Data freshness | As-of timestamp and delayed/indicative/snapshot status |

Details panel should include expiration payoff chart, stress scenarios, capital denominator, quote convention, risk and data caveats. Users can compare several rows with the same assumptions. Give them tools to reason about trade-offs, not an opaque AI score.

### 4.3 Ranking and explainability

Default ordering may be by expiration or ticker, or a clearly named user-selected metric. Do not compute an unvalidated "best trade", quality score, win-rate or expected return. A later optional user-configured research score may expose every component, weight, missing-data policy and formula. Any probabilistic model requires validation, assumptions, confidence and limitations; delta is not assignment probability. Probability of expiring ITM, probability of touching a strike, probability of profit and assignment are different concepts. For MVP, show observed inputs and deterministic scenario analysis only.

## 5. Quantitative specification

Implement auditable domain functions. State units, position side, contract multiplier, fees, as-of date, exercise/settlement assumptions and rounding. For MVP calculations below, standard physically settled US equity/ETF contracts only, one share-equivalent deliverable of M shares per contract, M typically 100, no adjusted deliverables. Fee-free examples below are mathematical fixtures, not trade ideas.

Use a decimal/fixed-point representation for money and a documented precision policy. Keep full calculation precision internally. Round only on display/settlement as appropriate. Validate finite positive quantities/prices, integer contract count, sensible strike/expiry, missing prices, crossed quotes, time handling, decimal parsing, and clearly handle zero denominators. Negative prices, unsupported deliverables or unknown contract terms fail safely. Persist price assumptions, data version and timestamps for comparisons.

### Definitions

- S0: underlying price at entry/reference; ST: underlying price at expiration.
- K: strike per share; p: received premium per share; M: multiplier; n: integer number of contracts; F: explicitly modeled fees in dollars.
- C: per-share stock cost basis or market reference value, explicitly selected and labeled.
- D: calendar days to expiration under documented exchange/session rules (not blindly UTC date difference).
- Gross premium = p × M × n. Net premium after modeled entry fee = gross premium − entry fee.
- Fees at close/assignment/exercise are separate scenario-specific inputs. Do not double count them. Use zero only when visibly assumed; clarify actual fees may differ.

### 5.1 Cash-secured puts

For initial standard contracts at expiration, ignoring fees and dividends:

- Gross strike collateral = K × M × n.
- Gross premium = p × M × n.
- Gross premium/collateral = p / K. For example, 2% means 2% of strike collateral received, not a guaranteed return.
- Breakeven = K − p. If including total relevant fees F, breakeven = K − p + F/(M×n).
- Expiration P/L = [p − max(K − ST, 0)] × M × n − scenario fees.
- Max profit = p × M × n before fees.
- Max loss if stock goes to zero = (K − p) × M × n before fees, assuming stock cannot fall below zero and standard terms.
- Stress loss at selected ST uses the same payoff formula.
- Potential purchase obligation at strike = K × M × n. Do not subtract premium from gross reserved collateral by default; distinguish economic breakeven and cash requirement. Broker buying power can differ.
- Breakeven buffer = (S0 − breakeven) / S0, not assignment probability.
- At expiration, ITM/OTM state is a model outcome, not a guarantee of exercise/assignment. Early assignment and operational/intraday risks exist. Do not claim assignment can always be avoided.

Fixture: K=20, p=0.40, M=100, n=1, S0=21, D=14, fees=0. Gross collateral $2,000; premium $40; gross ratio 2%; breakeven $19.60; P/L at ST=25 is +$40; at ST=15 is −$460; at ST=0 is −$1,960. Test several contracts and nonzero fees.

### 5.2 Covered calls

Assume the modeled account actually owns M × n eligible shares free for covering the calls. Otherwise mark "not confirmed covered" and do not include in covered-call position totals. No naked calls.

- Covered shares = M × n.
- Stock reference exposure = C × M × n. C can be acquisition basis for lifecycle accounting or current market price for incremental scenario analysis; show which.
- Gross premium/capital ratio = p / C under explicitly stated positive C.
- Expiration P/L including stock = [(ST − C) + p − max(ST − K, 0)] × M × n − scenario fees.
- Breakeven = C − p before modeled fees.
- Maximum modeled P/L at expiration = (K − C + p) × M × n before fees; may be negative for an already underwater stock position.
- Loss at zero = (C − p) × M × n before fees (for nonnegative economic cost); do not truncate negative numbers in a way that misstates P/L.
- Compare expiration stock-only P/L vs stock + short call; show capped upside and retained downside. Dividends/fees/taxes may differ; no automatic assumption of dividend receipt.
- Show deliverable shares/cash received on hypothetical assignment, early assignment risk, ex-dividend concerns and cost basis vs mark-to-market distinction.

Fixture: C=50, K=55, p=1.20, M=100, n=1, fees=0. Gross premium $120; stock reference $5,000; premium/reference ratio 2.4%; breakeven $48.80; maximum expiration P/L $620; ST=40 gives −$880; ST=60 gives +$620; ST=0 gives −$4,880.

### 5.3 Premium ratios, annualization and price conventions

Never label gross premium, cash flow or annualized premium as expected profit or a guaranteed yield. Default display: absolute premium, gross premium/collateral ratio and horizon. If annualized simple premium ratio is offered as an advanced optional analytical field, use (p/K) × (365/D) for standard puts with D>0, separately labeled as simple extrapolation assuming repeatable identical premium and full collateral utilization, ignoring losses/assignments/fees. Never automatically annualize 0DTE, near-zero DTE, a loss or unrealistic repeatability. Do not compound by default. Prefer not displaying annualized ratios at launch. Do not claim return on margin without verified denominator.

Show bid/ask/mid used. Mid = (bid + ask)/2 for valid two-sided quotes. Spread = ask − bid; spreadPct = spread / mid when mid>0. Flag zero bid, stale, crossed, missing, indicative and wide markets. Only include executable-quality research estimates with sufficient quote data; allow user input in calculators. Last trade is not a current bid.

### 5.4 Rolling calculator

Model a roll as closing existing position and opening another, never as cost-free avoidance of assignment. For a short option, net roll cash flow before fees = new opening credit − old closing debit, scaled by each leg's own quantity and multiplier. Include both trade fees. Realized P/L of old short position = original received premium minus closing debit minus relevant fees; new opening credit is not realized profit. Show combined cash flow, new expiration/strike, new collateral, changed time at risk, realized result, and separate new-position basis. Unequal quantity/multiplier supported only when safely modeled; otherwise reject.

Fixture: initial $100 received, close costs $250, new opening credit $300, one standard contract, fees ignored. Roll cash flow +$50, realized P/L on closed option −$150, new credit $300, new exposure still open. Test fee effects, net debit rolls and expired/assigned legs.

### 5.5 Time, volatility and advanced models

- DTE calendar and market session are different. Store UTC instants plus exchange session/date and display timezone; test daylight saving, holiday, early close and market-closed behavior using a verified calendar. Do not promise accuracy for unsupported markets or instrument-specific settlement.
- If vendor supplies IV/Greeks, cite feed, methodology where available and timestamp. If computed later, define model (exercise style, rates, dividends, time convention, solver, units), validate against benchmarks and disclose limitations. Delta is a sensitivity; IV is model-implied volatility, not a forecast.
- Expected move, if later included, must be explicitly model-based (e.g. spot × IV × square root of year fraction); not a guaranteed range or assignment probability. Avoid mixing calendar/trading-day conventions. Do not use an assumed volatility as market fact.
- Stress scenarios: underlying moves e.g. −30%, −20%, −10%, unchanged, +10%, +20%, +30%, plus zero and breakeven where relevant; report **expiration** P/L, not current mark-to-market or worst-path loss. Mark-to-market scenarios require a separate validated pricing model.
- Multi-position cash obligations should model simultaneous adverse outcomes. Do not offset collateral simply because different assets are correlated or expiry dates differ. Model concentration and scenario exposures, not broker-specific margin.

### 5.6 Calculator experience

Provide free manual-input calculators usable without authentication or live quotes: cash-secured put, covered call, rolling and basic collateral position sizing. Inputs have sensible test/example defaults clearly labeled hypothetical, validation, editable quantities/fees, accessible payoff chart, key numbers, table of scenarios, copy/share link containing only non-sensitive input state (no account identifiers), and methodology. Results should update quickly. No order submission. Add a "try on symbol" bridge to permitted option research when available.

## 6. Wheel and portfolio lifecycle

This is a durable differentiator because traders need to track what actually happened, not only today's top premiums.

### 6.1 Wheel simulator (educational)

Manual price/premium path inputs or explicitly fictional scenarios. Simulate a cash-secured put opening, closing/expiration, possible assignment, shares acquired, covered-call opening, closing/expiration or assignment. Allow stock drawdown and long periods without premium opportunities. Show cashflows, total realized P/L, unrealized share P/L, open-option liability, capital tied up, fees and time. Distinguish a hypothetical future path from backtest or live performance. Do not imply the wheel is safe or profitable.

### 6.2 Persistent trade journal (private P1)

Use event-based position accounting to trace open/close, expire, partial close, roll, assignment, exercise, stock purchase/sale, dividends and fees. For the initial covered-call/wheel workflow restrict to clearly modeled physical delivery. Support CSV import only with validated format, dry-run, preview, duplicate detection, explicit confirmation and escaping spreadsheet formula cells. Manual entry first; no brokerage credentials required.

Suggested fields: user/account scope, event ID, timestamps and timezone, instrument/contract stable ID, action, quantity, side, unit price, multiplier/deliverable, fees, currency, linked event/position, source, notes, effective date and version. Use idempotency keys and transactionally update derived state. Correct mistakes through auditable reversal/edit history, not silent destruction of prior events. Keep journal private; do not send symbols, quantities or balances to ads/telemetry/LLMs.

Portfolio views:
- Realized option P/L, stock realized P/L, unrealized P/L, net fees, cashflows and open positions (all distinct).
- Short-put gross collateral by symbol/expiry; reserved versus configured available cash; share coverage and duplicate coverage detection.
- Closing mark and timestamp or missing-mark state; missing marks excluded/ explicitly identified, not treated as zero.
- Hypothetical downside scenarios and concentration across same-underlying positions.
- Calendar of earnings, ex-dividend dates, expirations and user-defined reminders, where coverage supports them.
- Wheel episode grouping, historical capital usage, holding period and cumulative net P/L; disclose that an economic adjusted basis is not tax basis. Taxes, wash sales and broker accounting outside MVP.

Example acceptance: short put with $40 credit then 100-share assignment at $20 creates stock lots and closes option event without double-counting premium; later covered call receipt, repurchase or assignment must reconcile all cash and share balances. Test partial quantity, roll, duplicate import, and cross-user isolation.

### 6.3 Alerts and saved research

Saved watchlists and filters scoped to authenticated users. Alert triggers on user-defined criteria (premium threshold, spread, expiration, earnings date change or price/strike distance), not predictive trade signals. Show as-of times and delay status in messages. Debounce/idempotently send, avoid repeated spam, support opt-in/unsubscribe, delivery failure handling, rate limits and user preferences. No private data in public paths. Start with in-app alerts; email only after provider/user consent and approved costs.

## 7. Market data architecture and provider evaluation

This is a business-critical workstream. Do not assume that a free stock quote endpoint, broker feed, development API key, open-source client or personal subscription grants commercial option-chain display, redistribution, retention or backtesting rights. Delay alone is not a blanket exemption. Resolve requirements with the provider and applicable exchange/OPRA terms before displaying any real feed publicly.

Official reference starting points (verify current agreements and terms; not legal advice):
- OCC options disclosure document: https://www.theocc.com/company-information/documents-and-archives/options-disclosure-document
- Options Industry Council educational material: https://www.optionseducation.org/
- OPRA vendor and data information: https://www.opraplan.com/
- OCC annual volume: https://www.theocc.com/ (research demand indicator, not a revenue forecast)

### 7.1 Data provider decision gate

Write a provider evaluation memo before implementing a live vendor. For each candidate, get current written terms and pricing for:
- US equity/ETF spot and historical OHLC; option reference/contract identifiers, expirations, strikes, deliverables, exercise/settlement.
- Quotes (bid, ask, as-of), trades, size, volume, OI and dates, implied volatility/Greeks (including model/source), corporate actions and calendars.
- Real-time vs delayed vs EOD vs historical coverage; exchange-session behavior and freshness; snapshot consistency.
- Commercial public display and subscriber display; derived metrics, redistribution/API, caching and retention, historical backtests, user classifications, exchange obligations/reporting, attribution.
- Full chain and bulk/market-wide snapshot availability, request/rate limits, pagination, batching, websocket vs polling, retry behavior, costs, scaling ceiling and historical depth.
- Reliability, contractual SLA/support, schema change handling and reconciliation; outage fallback; terms for derived products.
- Practical cost estimates for 100, 1,000 and 10,000 relevant users, full screener universe, free vs paid tiers, and alert scans.
- Whether vendor contract requires other approvals or agreements. Do not treat an API trial as permission for commercial distribution. If uncertain, mark blocked and ship manual calculators with demo fixtures only.

Compare at least three viable options if possible, including delayed/EOD choices. No vendor is preselected by this brief. Start with bounded supported symbols/universe and modest update frequency **only after terms are clear**. Validate sample datasets against independent reference where permitted.

### 7.2 Provider-neutral interfaces

Conceptual interfaces, adapt to repository language/structure. Avoid adding a new service or database unless benchmark and current architecture justify it.

```typescript
type DataStatus = "realtime" | "delayed" | "end_of_day" |
  "indicative" | "demo" | "unavailable";

type Provenance = {
  providerId: string;
  observedAt: string;         // UTC ISO instant if known
  ingestedAt: string;
  sessionDate?: string;       // exchange session
  status: DataStatus;
  qualityFlags: string[];
  sourceRecordId?: string;   // internal, non-secret
};

interface OptionsDataProvider {
  // Use actual repository types; prices as decimal strings/fixed-point.
  getReferenceContracts(request: ContractQuery): Promise<ContractPage>;
  getChainSnapshot(request: ChainQuery): Promise<ChainSnapshot>;
  getUnderlyingSnapshot(request: QuoteQuery): Promise<UnderlyingSnapshot>;
  // Optional, capability-gated; do not imply every vendor supports these:
  getHistoricalSnapshots?(request: HistoryQuery): Promise<HistoryPage>;
  getCorporateActions?(request: CorporateActionQuery): Promise<CorporateActionPage>;
}

interface OptionsAnalytics {
  cashSecuredPut(input: CashSecuredPutInput): PutMetrics;
  coveredCall(input: CoveredCallInput): CallMetrics;
  roll(input: RollInput): RollMetrics;
  expirationPayoff(input: PayoffInput): PayoffPoint[];
}
```

Do not blindly copy illustrative symbols into production. Use the repository's actual type system and runtime validation. Providers must return normalized nullable fields and explicit capability flags. Include price units/currency, contract multiplier, deliverables, exercise style, settlement type, bid/ask source and timestamp, OI date, expiry session, contract identifier, underlying quote timestamp and freshness. Never substitute synthetic values for missing real fields.

Normalization: canonical internal symbol/instrument identifiers, mapping across provider symbol formats, authoritative corporate-action identifiers, stable option contract identity and schema version. Do not parse arbitrary ticker text as a trusted path or assume all contracts are 100 shares. Do not silently mix feeds or unaligned snapshots.

### 7.3 Ingestion, caching and query architecture

Proposed pattern:

```text
authorized vendor / demo fixture
         |
server-only adapter + capability / entitlement check
         |
normalized validated snapshot + freshness metadata
         |
rate-limited scheduler / cache / permitted storage
         |
deterministic analytics + screening query
         |
typed server API -> public tools / private dashboard
```

- Begin with in-process existing supported cache or existing persistence. Use Redis/job queue/relational tables only when required and compatible with actual deployment. No infrastructure sprawl. Cost limits and concurrency caps are mandatory.
- Large universe screens should use bounded precomputed normalized snapshot batches and indexed filters, not issue thousands of vendor calls per user request.
- Each snapshot records provider, observation time, ingestion time, market session, coverage and quality flags. Do not label stale values live. Distinguish market closed from stale or provider failure. Set freshness thresholds according to data rights and feed characteristics; configurable and documented.
- Cache keys include provider, entitlements/visibility, symbol, expiry, data schema and query version. Never share a private portfolio cache across tenants. Do not cache restricted data to a public CDN. Keep retention/expiration subject to terms.
- Ingest with schema validation, deduplication, idempotency, controlled backoff, jitter, bounded retries, timeout and circuit breaker. Handle 429s, upstream failures, empty/partial chains, nulls, malformed data and schema changes.
- Bounded page sizes and server-enforced filter allowlist; use prepared/parameterized queries, deterministic tie-breakers and cursor pagination once necessary. Return coverage and snapshot context along with result rows. No scraping as a shortcut for restricted data.
- Don't silently switch from real to demo; a demo route/flag uses an isolated data namespace and visible DEMO label. In production if provider is unavailable, show unavailable or legally cached stale data with timestamp; never fake quote or analytical values.
- Where feasible add provider contracts and recorded sanitized fixture tests. Do not persist real restricted data for tests. Use synthetic fixtures for CI.

### 7.4 Persistence model (logical; only implement when needed)

| Entity | Purpose / important keys |
|---|---|
| instruments | Canonical identity, venue, currency, type, symbol aliases |
| option_contracts | Contract ID, underlying ID, expiry, strike, type, terms, deliverable, source |
| chain_snapshots / option_quotes | Contract + as-of + provider; quote fields and provenance; retention gates |
| underlying_snapshots | Underlying + as-of + provider, observed price/trade status |
| corporate_events | Source, confirmed/estimated status, timestamp, changes |
| users / entitlements | Existing auth identity; server-side feature/access control |
| watchlists / saved_screens | Owner ID, validated filter JSON schema version |
| journal_events / positions | Owner/account scope, idempotent event ledger, derived state |
| alert_rules / deliveries | Owner, thresholds, channel, consent, deduplication |
| strategy_runs | User/run ID, dataset version, assumptions, execution model, result manifest |

Store only what is needed, legally permitted and useful. Do not introduce a database purely for anonymous calculators. Index actual access patterns; immutable/mutable fields and migrations documented. Monetary values are decimal or fixed-point with explicit currency. Use tenant-safe row/query enforcement and test it. Backups encrypted; restore test for critical data.

### 7.5 API contracts

Adapt to existing route handlers and patterns. Example surface:
- GET /api/options/expirations?symbol=...
- GET /api/options/chain?symbol=...&expiry=...
- POST /api/options/screen with validated bounded filter schema (or GET for shareable non-private filters).
- POST /api/options/calculate (optional; pure client math fine if shared tested implementation).
- Private authenticated endpoints for saved screens, watchlists, journal and alert preferences.
- Internal ingestion/jobs endpoints protected from public invocation; health endpoint exposes only safe aggregated state.

Error responses stable codes and actionable descriptions: invalid_filters, unsupported_contract, quote_unavailable, stale_data, provider_rate_limited, entitlement_required, service_unavailable; no raw internal traces. Return request ID, data status, as-of, coverage and methodology version. Paginate and limit payloads. Client cannot determine entitlements; server validates. Do not expose upstream keys, vendor raw responses or restricted data via API.

## 8. System architecture, testing and operational quality

### 8.1 Repository structure

Do not enforce new folders if existing conventions are suitable. Logical separation:

```text
domain/options/        precision, payoff functions, metrics, contract validation
data/providers/        authorized adapters, fixtures, normalization, capabilities
services/options/      snapshot access, screening, orchestration
components/options/    UI, filters, chart, results, empty/error states
routes/options/        actual application router routes and APIs
tests/                 unit, contract, integration, e2e, fixture data
docs/                  product roadmap, architecture, methodology, launch gates
```

Keep options domain independent of framework/browser, no direct provider calls inside component rendering. Use existing shared charts and design tokens. Separate read-only research analytics from private user state. Write small architecture decision records for important choices (provider, cache, precision, auth, historical data, entitlement policy). Adopt additional dependencies only for justified benefits; pin and audit them.

### 8.2 Testing matrix

| Type | Must cover |
|---|---|
| Financial unit / golden fixtures | Put/call math above; below/at/above strike, zero price, quantities, fees, breakeven, valid/invalid denominator, precise decimals, roll credit/debit |
| Property / invariants | Put payoff monotone with spot; covered-call payoff capped above strike; net fee lowers P/L; quantity scaling; no NaN/Infinity or false defaults |
| Contract / normalization | Missing/zero/crossed bid-ask, adjusted deliverable, multiplier, incomplete pages, date/time, symbol aliases, schema mismatch |
| Screener | Filters combine correctly, sort stable, pagination, stale/missing exclusions, visible coverage, budget/collateral constraints |
| Lifecycle | Open, close, partial, expire, assign, roll, shares, fees, duplicate imports; reconcile cash/stock; no double-count |
| Access control | Anonymous vs paid; cross-user read/write/export; IDOR; shared cache and direct API requests; webhook replay |
| UI / e2e | Hub, calculators, stock cross-link, chain, screener, filter deep-links, loading/empty/stale/error, mobile and keyboard |
| Regression | Existing homepage, critical stock pages, search, chart data disclosure and navigation; check no unstyled/white page |
| Performance | Server response budget, payload sizes, repeated scans, upstream rate limits, mobile loading |
| Release | Clean production build, migration dry run, smoke test preview, config sanity, feature flags, rollback rehearsed |

Use existing test tooling or choose minimal compatible framework after discovery. Establish baseline first; record existing failures separately rather than silently disabling tests. Independent review of formulas and P/L fixture arithmetic is required before customer-facing release. If source terms or model behavior are uncertain, provide a failing/blocked state, not invented certainty.

### 8.3 Security and privacy

- Validate untrusted input on server, permit only expected symbols/filters/currencies/length/ranges. Parameterized queries, output encoding and protection against injection, SSRF, arbitrary endpoint selection, malicious CSV/formula injection and unbounded queries.
- Server-only provider credentials with least privilege. Separate dev, preview and prod. Ignore secret files; scan commits and build artifacts; do not run secret-dumping commands. If an exposed secret is identified, stop, redact, notify the owner without redisplaying it, and recommend rotation/revocation and incident review.
- Reuse existing auth where sound; secure sessions, authorization per resource, CSRF protections where relevant, rate limiting and anti-abuse. No unrestricted export/download. No user financial data sent to third-party AI, analytics or error tracking.
- Privacy by design: minimal collection, clear data purposes, data deletion/export policy, journal private by default, redact logs and traces. No real account or private positions in screenshots/demos.
- If billing later introduced, use hosted verified checkout and validate signed server webhooks with idempotency, retries, purchase/cancel lifecycle and reconciliation. Do not store payment card details. Do not grant entitlement based on UI or URL params. Explicit owner approval and configuration required.
- Minimize dependency attack surface; enable automated security checks appropriate to stack. Do not claim compliance or security certification unless verified.
- Keep automated assistants read-only for customer research; no model access to order submission, secret stores or private account data. If AI is later approved, treat fetched news/filings/text as untrusted data and strip instruction-like content from effects. All tools allowlisted and least privilege.

### 8.4 Observability, latency and release

Proposed measurable performance goals (tune to baseline rather than inventing SLA):
- Pure calculator updates within 100 ms for ordinary inputs on target device.
- Cached paginated research screen p95 server response under 1 s in a defined fixture load test; uncached fetch explicitly indicated.
- No unbounded full-table payloads or network waterfalls. Virtualization/pagination as needed. Track Core Web Vitals and mobile usability rather than claiming improvement before measuring.
- Ingestion metrics: coverage %, last successful observation, stale/malformed/unsupported counts, vendor latency/429s, cache hit rate, job backlog, cost/request and budget.
- Business measures: calculator completion, screener activation, saves, repeat visits, pricing clicks, subscription conversion/churn — privacy-preserving, no trade details.

Use CI lint/typecheck/tests/build, preview deployment, browser-based critical smoke tests and screenshot diffs for sensitive layouts. Validate CSS/assets, dark/light and mobile. Protect main; one approved PR per milestone/submilestone; migration backup and safe rollback; feature flag off to restore behavior. Avoid deploying changes just because a build passes. No automatic merging/deploying without authorization. If current environment lacks preview, propose one and document local validation fallback.

## 9. Adjacent ProStockCharts product expansion

Do not convert this into a giant all-at-once terminal. The options product is P0/P1. Audit existing functionality; improve rather than duplicate.

### 9.1 Stock research and discovery (P1; leverage existing pages)

- Improve current stock pages around data provenance, price timestamp, market session, historical charts, performance, range, key financial metrics, earnings dates and reliable fundamentals. Data availability and licensed sources determine which widgets ship.
- Add research tab/section with relevant symbol options links, implied volatility only if valid, earnings event context, shareable chart and comparison.
- Equity screener: bounded filters for market cap, sector, price, volume, performance, fundamentals and user-defined watchlists. Clearly define units, frequency, adjusted/unadjusted returns, valuation denominator and missing data. Do not invent valuations or analyst consensus.
- Compare stocks: synchronized historical date range, normalized performance and appropriate benchmark, sector/fundamental indicators; distinguish price return from total return. Expose data gaps.
- Dividend and earnings research: dividend events, payment/ex dates, historical distributions, yield method, estimated vs confirmed earnings, source/as-of. No guarantees of future distributions. Avoid duplicate calendar data.
- Alerts and favorites reuse account/watchlist layer. No news scraping without rights. Preserve existing disclosure protections and content pages.

### 9.2 Market overview (P1/P2)

Build a useful entry point if data scope supports it: market/sector performance, index and ETF snapshots, movers for clearly defined universe/session, economic/earnings calendar, breadth metrics only when underlying universe and methodology are accurate. Charts/heatmaps may be valuable; no fake realtime label, no fabricated movers. Use licensed feeds or allowed public data, and show as-of times. Consider an embeddable chart only if data permissions allow.

### 9.3 ETF Intelligence (P2/P3)

After options traction, expand from basic ETF research into a differentiated dataset and tool suite:
- ETF pages: issuer, fund objective, expense ratio, AUM, distributions, holdings as-of, benchmark, asset type, historical performance with source.
- ETF holdings overlap: normalize holdings identity and weights, calculate weighted overlap as sum across shared holdings of min(weightA, weightB) only for comparable complete weight bases; report unclassified cash/derivatives/data gaps and stale holdings. Explain method; no assumption identical exposure if holdings are incomplete.
- Portfolio look-through and concentration: multiply user-entered allocations by verified fund holdings and sum exposures; maintain privacy, disclose missing holdings and cash. Do not interpret as individualized advice.
- ETF comparison: costs, concentration, exposure, distributions, returns, risk statistics with correct windows/definitions. Covered-call ETF research should explain distributions are not guaranteed total return; distribution source, possible return of capital, upside trade-offs and methodology.
- Initial free tools: expense ratio comparison, weighted overlap calculator (manual inputs if data unavailable), performance comparison. Premium: saved portfolio analysis/reports, alerts and licensed deeper datasets.
- Do not mislabel ticker data, use issuer assets without permission, or assume daily holdings publication/availability for all funds.

### 9.4 Economic data and financial calculators (P3)

Build only after core retention is validated; reuse data, chart and SEO architecture:
- Public economic indicator charts with original source, revision/as-of dates and release calendars; review FRED/agency series-specific reuse rules.
- Market hours and expiration calendar backed by verified exchange calendars.
- Return/compound calculator, position-sizing and portfolio allocation calculators with clearly labeled hypothetical assumptions; no individualized recommendations.
- Dividend and fee impact, percentage-change tool, volatility explainer; all manually usable without data feed.
- Optional commodities links to the owner's separate LiveOilPrices project only if it serves users and is permitted; avoid unnecessary cross-project coupling.

### 9.5 SnapCharts / shared technology

If a separate chart product exists, examine opportunities to share reusable chart/embedding modules and outbound sharing without changing product ownership or routes. Verify license/data terms, code ownership, and actual audience overlap before any consolidation. Do not copy an entire independent project or close existing sites as part of this task.

## 10. Historical research and backtesting (P2 gated)

Backtesting is a potentially strong premium product, but it is deliberately not in the MVP. A strategy backtest must use actual authorized, point-in-time historical option-chain observations with reference contracts and corporate actions. Stock OHLC alone, current chains, or retroactively generated theoretical premiums are not a historical options backtest. Synthetic scenarios can be offered as a separate simulator with explicit labeling.

### 10.1 Scope

Start with a transparent rule-based short-put/covered-call/wheel research study on a limited universe where data quality supports it. Parameterize:
- Universe as of each observation, no survivorship-only list; include delistings/corporate actions where data supports them.
- Entry evaluation time, DTE, strike/moneyness or delta bounds, liquidity filter, collateral rule, earnings handling, hold/close/roll rule.
- Reserve collateral, share coverage, max simultaneous positions, commissions, bid-ask/slippage assumption, cash yield if applicable and documented.
- Use only information known at decision time. No forward-filled events/ratings or look-ahead in strike selection. Record no-trade reasons.
- Exercise/assignment simulation: documented simple assumption at expiry for supported contracts and conservative handling of early assignment, holidays, dividends, gaps, settlement and assignment uncertainty; if not modeled, say so. Avoid pretending intraday/early-exercise behavior can be inferred from daily bars.
- Conservative execution convention: entry at bid and exit at ask (plus configured slippage/fees) from actual valid quote observations, not fantasy fills; no trade when quote missing or invalid. Mark price vs cashflow distinction. Sensitivity analyses.
- Benchmark with transparent equivalent invested/collateral capital; distinguish stock buy/hold, cash and total/price return appropriately. Use equal time windows and include losses, open positions and capital/cash idle periods. Out-of-sample and walk-forward studies; no claims of future performance.

Outputs: full equity curve, net P/L including modeled fees, drawdown, capital utilization, realized/unrealized, trade count and outcomes, assignment frequency under model, holding periods, turnover, coverage/omissions, parameter sensitivity, benchmark comparison and dataset/assumptions/report manifest. Never hide losing periods or promote cherry-picked Sharpe/win rate. Explain limitations and model-to-market differences.

### 10.2 Reproducibility, cost, and launch gate

Use an independent job with bounded parameters/run sizes, cost controls, queue timeout and cancellation. Persist or export run manifests with code/methodology version, dataset version, timestamp, query, input hashes if permissible, seed where relevant and warnings. Repeated same inputs/version should reproduce results. Validate with reference fixtures including stock gap, corporate action rejection, partial/missing chain, quote spread, assignment and end-of-period liquidation/marking. Run sample cases manually. Launch only with signed-off data rights, model review and demonstration of point-in-time semantics, lifecycle accounting, price convention and cost economics.

If existing quantitative research code elsewhere can help, review code rights/ownership, quality, testability and dependencies first. Do not transfer private datasets, course material or employer assets. No automated trade execution. IBKR or other broker read-only import may be considered later with approved API terms, secure delegated authorization and user consent; no write/trade privileges in this roadmap.

### 10.3 Later advanced research

Defined-risk credit spread scenarios (correct leg directions, quantity/multiplier, width, net credit, expiry payoff and early-assignment/pin/liquidity risks); multi-leg quote/fill caveats. 0DTE research requires a distinct intraday dataset, precise session/settlement rules, risk disclosure, no annualized short-duration returns, and separate product review. Index options and cash-settlement differ from standard equity contracts; do not simply extend existing assumptions.

## 11. Growth, SEO, and monetization

### 11.1 High-intent acquisition strategy

Focus on searches for a task users need to complete rather than thousands of auto-generated articles. Ship public calculators and useful research pages; add indexable symbol pages only for supported symbols with substantively unique authorized data, text and navigation.

Candidate content clusters (keyword hypotheses; measure actual demand):
- Cash-secured put calculator, premium on collateral, cash-secured put screener.
- Covered call calculator, covered call screener, call assignment scenario.
- Wheel strategy simulator, wheel tracker, rolling options calculator.
- Options chain for a supported symbol; earnings calendar; options expiration calendar.
- ETF overlap calculator, ETF expense comparison, stock comparison.
- Educational explanations linked directly to calculators and transparent examples, reviewed for accuracy.

For each page: unique title/meta description, canonical URL, useful H1 and actual interactive utility, timestamp/source when data shown, internal link to related stock/strategy/calculator, original methodology and risk context. Server-render indexable content where compatible; ensure bots and humans get materially consistent content. Schema.org markup only for verified content/allowed types. Generate sitemaps from qualified pages; exclude private, duplicate filter permutations, empty, unsupported and low-value pages via noindex/appropriate status and canonical policy. Don't create endless thin ticker/expiration combinations. Do not index simulated data as current real data. Use Search Console and approved analytics (no PII or trade details). Verify indexing and performance before scaling.

Free calculator inputs should work without signup. Invite users to save research or track positions after obtaining value. Do not wall off basic accuracy, source labels, risk explanations or critical disclosures. Add unobtrusive feedback and pricing interest events. Use genuinely helpful original articles, changelog, product walkthroughs and public methodology as distribution. No spam link building, fabricated testimonials or financial performance claims.

### 11.2 Proposed packaging — experiment, do not hardcode prices

| Tier | Proposed feature boundary | Price hypothesis |
|---|---|---|
| Free | Calculators, education, selected allowed delayed/snapshot pages and bounded screening, basic charts | $0 |
| Pro | More screening/filter flexibility, saved screens, private journal/watchlists, alerts, wheel analytics subject to rights/cost | $29/mo test |
| Advanced (later) | Validated historical backtests, richer portfolio analytics, licensed data export/integration | $59/mo test |

Prices are starting hypotheses for market testing, not finalized. Provider entitlements and per-user cost may require different tiers, delay, caps or fees. Start with transparent waitlist/founding pilot and feedback; no payment flow until owner approval. Test willingness to pay before purchasing expensive full-market feeds. No hiding material limitations or misleading "live" claims behind paywall.

Track acquisition → usage → save/sign-up → conversion → recurring engagement → churn. Evaluate contribution margin by tier = net subscription revenue minus attributable data/exchange fees, infrastructure, payment fees, support and other variable costs. Report actual traffic and paid users; do not infer revenue from visitor count. Paid features should solve recurring workflows, not paywall core public explanations.

### 11.3 Distribution and reusable commercial assets

- Shareable payoff diagrams and sanitized links; do not include private holdings or account.
- Public methodology pages and research explainers; open-source only selected owner-approved code, not commercial data.
- Weekly educational market research summary (data permitted, source/time visible; no trade recommendations), opt-in notification only.
- Data APIs/embeds later only if redistribution and entitlement explicitly authorized.
- Consider referral/affiliate revenue only with clear disclosure and legal/owner review. Do not recommend products or broker relationships solely for commission.
- Retain data and calculation quality, journal workflow and distribution as the durable advantage, rather than shipping generic AI-written content.

## 12. Milestone roadmap and release gates

Implement in sequence. Time blocks are illustrative for a small engineering team; use acceptance criteria rather than forcing calendar deadlines.

### Milestone 0 — discovery and foundations (start here)

Deliver:
1. Read repository instructions and package manifests, list relevant current routes, components, data adapters, auth, database, deployment pipeline, existing SEO/data disclosures, tests and branch state. Run existing baseline commands where safe; no secret output. Do not change existing production settings.
2. Audit actual site and code behavior: stock pages, quote data/time labels, chart rendering/mobile, existing analytics, data cache, request costs, CI preview and potential regression areas. Identify where options UI integrates cleanly.
3. Create/update an appropriate docs location (adapt to current repository conventions):
   - product roadmap (this brief plus milestone statuses, scope)
   - architecture / data model and decisions
   - provider evaluation + licensing/cost matrix
   - risk/methodology and tests plan
   - analytics / SEO baseline and release checklist
4. Present recommended minimal approach, dependencies, files, phased PR plan, open decisions, technical/market-data blockers, questions for owner, and estimate.
5. Identify which free calculator release can ship without purchasing data. Keep demo isolated.

Acceptance: baseline build/test evidence; current architecture verified against code; no unrelated changes; approved first-release plan. If baseline fails, document and propose minimal fix; do not conceal. Stop and ask for owner review at discovery gate unless explicit approval already exists.

### Milestone 1 — options hub + manual calculators (public value first)

Deliver: options landing/navigation, put and covered-call calculator, rolling/position sizing as small follow-ups, shared pure analytics library, fictional defaults labeled, accessible payoff charts/scenarios, methodology/disclosures, stock page links, mobile and SEO metadata, analytics events if approved. No real market-data dependency, anonymous usage works.

Acceptance:
- Golden fixtures in Section 5 pass; deterministic input validation and no NaN/Infinity.
- Accurate gross collateral, premium, breakeven, expiration P/L and scenario-risk fields; no profit guarantee or default annualized yield.
- Existing homepage/stock pages build and render in preview, charts/disclosures preserved.
- Share links contain only calculator inputs; no PII/credentials.
- Responsive and accessible; empty/error/defaults tested; indexable landing/tools with valid canonical links.

### Milestone 2 — normalized options chain (provider-dependent)

Deliver: approved provider adapter, demo fixtures, normalization, capability/freshness metadata, bounded cache, single-symbol chain, contract detail bridge to calculators, methodology/data-status display, provider failure states, operational metrics.

Acceptance: documented written data rights + budget; sample normalized contract reconciliation; stale/zero/crossed quotes excluded or labeled; unsupported deliverables safely rejected; rate limits, pagination, timezones, underlying/option alignment tested; no secrets in frontend/logs. If rights unresolved, demo stays clearly demo, public real feed stays disabled, no purchases. Do not block Milestone 1 on this.

### Milestone 3 — P0 screeners and comparison

Deliver: cash-secured put and covered call research, reusable filters, table, shareable non-private comparisons, liquidity filters, price/credit/collateral stress metrics, known/unknown events, bounded scan universe and pagination. Start with a defined limited universe supported by feed, expand only on measured costs.

Acceptance: deterministic screener matches reference fixture results; budgets respected; excluded/missing/stale coverage visible; no false probabilities or opaque rankings; endpoints load tested; owner approves UX and metrics; feature flag/release gate.

### Milestone 4 — retention: wheel, journal, portfolio and saved research

Deliver: manual wheel scenario simulator, auth-based watchlists/saved screens, event-based journal, collateral/share coverage, wheel episode tracking, basic alerts and calendar, import only after security/accounting review.

Acceptance: financial lifecycle fixtures reconcile; cross-user isolation, private cache and data deletion/export tested; no broker credentials; no private data in analytics or share links; alerts idempotent and consent-based.

### Milestone 5 — monetization and core stock/ETF expansion

Deliver: pilot pricing page, feature limitations from server entitlements, user feedback, stock cross-link/compare/calendar improvements, basic ETF research where data permits. If separately approved, hosted billing integration with signed idempotent webhooks and cancellation reconciliation.

Acceptance: owner approval of pricing and data costs/terms; free tools remain useful; private/pro data protected; onboarding/payments in approved sandbox; retention and usage metrics demonstrable; don't launch unsupported features or paid promises.

### Milestone 6 — validated backtests and broader analytics

Deliver: point-in-time licensed historical options dataset assessment + bounded research engine, reproducible run manifest and reports, model/market execution limitations, ETF comparison/holdings overlap if permitted. Split into small PRs. More complex spreads, 0DTE, read-only brokerage integrations and economic chart expansion are separately gated P3 projects.

Acceptance: data rights and compute budget; independent model review; no survivorship/look-ahead claims without evidence; comparable benchmarks; repeat run reproducibility; stress and lifecycle tests; user demand verified. Owner review before enabling any production historical data/premium feature.

### Suggested sequence over 90 days

- Days 1–15: discovery, baseline, provider rights/cost decision, first free calculator development.
- Days 16–30: hub, calculators, methodology, preview and first public release only if approved.
- Days 31–45: approved data adapter/chain; if blocked, continue manual calculators and research UX.
- Days 46–60: limited universe screener and comparison.
- Days 61–75: saved research, wheel/journal and launch pilot (not necessarily billing).
- Days 76–90: evaluate activation/retention and unit economics, fix gaps, choose paid rollout or next adjacent feature. Do not rush historical backtesting or full brokerage integration.

## 13. Definition of done for any PR

- [ ] Scope ties to one approved milestone; no unrelated refactors.
- [ ] Existing features, canonical routes, CSS, navigation and data disclaimers preserved.
- [ ] Quantitative formulas reviewed; tests include fixtures and bad-data cases.
- [ ] Data rights, provenance, timestamps, missing/stale behavior and limitations documented.
- [ ] Loading, empty, success, error, responsive mobile, dark/light and accessible states tested.
- [ ] Lint/typecheck/unit/integration and production build run with evidence; preview smoke tests passed or documented limitation and owner decision.
- [ ] No secrets, private data, paid vendor calls or nonpublic third-party/employer materials introduced.
- [ ] Authentication/authorization, abuse/rate controls and cache visibility reviewed when applicable.
- [ ] Migrations/backups/rollback and monitoring documented where applicable.
- [ ] No fabricated quotes/returns, "best trade"/guaranteed-income claims or unvalidated model probabilities.
- [ ] User-facing claims, data methodology and instructions match actual current implementation.
- [ ] Changelog, roadmap, docs and next task updated; owner can review before merge/deploy.

## 14. Initial task to execute now

**Do Milestone 0 only.** Read the current repository, inspect relevant architecture and run safe baseline checks; do not start a multi-feature rewrite. Report using this structure:

1. Current state: verified framework/router, chart components, provider, persistence/auth, data disclosure and deployment setup.
2. Existing reusable capabilities and gaps, with actual files.
3. Proposed architecture for anonymous calculators now and provider-neutral options data later.
4. First public release: specific routes, UI structure, functions, tests, SEO/analytics and scope exclusions.
5. Provider decision matrix and unresolved rights/cost questions; do not request or expose keys.
6. Milestone 1 PR breakdown: file ownership, acceptance criteria, risk, preview/rollback strategy and estimated effort.
7. Questions requiring owner decisions (commercial data, authentication/billing, deployment, priorities) and safe defaults.
8. Recommendation: exactly one next implementation task.

After discovery is reviewed, implement Milestone 1 incrementally. Prefer shipping a polished, accurate, production-ready free tool over scaffolding many unfinished pages. The goal is a sustainable financial intelligence business, not simply a large codebase.

---

## Appendix A — example user journey (fictional data)

A visitor searches for a cash-secured put calculator and arrives at the free tool. They enter a hypothetical $20 strike, $0.40 premium, 14 days and one standard contract. They see $2,000 gross collateral, $40 gross premium, 2% premium/collateral, $19.60 expiration breakeven, and modeled losses at lower stock prices. They can inspect the payoff line and assumptions without signing up.

They navigate to the screener, select their own criteria and compare supported contracts. The product shows quote timestamps, data delay, missing coverage, bid/ask spread and potential purchase obligations. They can save a screen and manually track a position after creating an account. Rolling or assignment is recorded as separate accounting events. No message suggests a guaranteed return or places a trade. The user returns because the workflow saves time and helps them understand risk.

## Appendix B — open decisions for product owner

- Confirm the brand/nav label: Options Intelligence (recommended) vs an alternative.
- Whether to launch calculator-only before live data. Recommended: yes.
- Target data cost ceiling, commercial data rights and desired delayed vs real-time service; no implied approval.
- Confirm existing auth/storage provider and hosting expectations after repository audit.
- Which users/features should be tested for pilot pricing.
- Whether to prioritize wheel journal or ETF overlap after P0 screening based on measured usage.
- Whether to offer optional analytics integrations, email alerts or read-only brokerage imports after security/privacy review.
- Appropriate independent review of product risk disclosures, market-data obligations, employer-related outside activities and customer-facing investment-advice boundary.

All architectural paths, pricing, thresholds, milestones and sample inputs in this brief are proposed defaults pending validation. The repo was not modified and current production traffic, provider rights, subscription performance, infrastructure and private code were not audited when this document was drafted. The implementation agent must verify before acting.

