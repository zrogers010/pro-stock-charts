# Milestone 0 Baseline

Audit date: 2026-12-26  
Code baseline: `main` at `c3d7b84` (`Merge pull request #26`)  
Live site: https://prostockcharts.com  
Local checkout note: the workspace started 6 commits behind `origin/main` and was fast-forwarded before baseline commands so results match current `main`.

## 1. Current state

### Stack

| Area | Verified current state |
|---|---|
| Framework | Next.js 14.2.35 App Router, React 18, TypeScript `strict` |
| Styling | Tailwind CSS 3, dark shell (`#09090b`) |
| Charts | `lightweight-charts` via `components/StockChartEnhanced.tsx` |
| Market data | `yahoo-finance2` in `lib/yahoo.ts`, `lib/stock-data.ts`, API routes |
| Auth | None |
| Database | None |
| Persistence | Browser `localStorage` for watchlist, recents, chart layouts |
| Analytics | Optional GA4 via `NEXT_PUBLIC_GA_MEASUREMENT_ID` |
| Tests | Vitest, 9 files, 112 tests |
| CI | GitHub Actions `Build`: `npm ci`, `seo:check`, `build`, `smoke:prod` |
| Deploy | Docker standalone image, `scripts/deploy-docker.sh`, nginx in front of the live site |
| Secrets | `.env.example` lists only public analytics/verification IDs. No market-data API keys. |

### Public routes

Canonical ticker route remains `/stock/[SYMBOL]`.

Hubs and tools:

- `/`, `/stocks`, `/etfs`, `/crypto`, `/commodities`, `/futures`, `/indices`
- curated `/{hub}/{asset-slug}-chart` pages
- `/stock/[symbol]`
- `/market-movers`, `/compare`, `/compare/[slug]`
- `/indicators`, `/indicators/[slug]`, `/learn/[slug]`
- `/tools`, `/tools/position-size-calculator`, `/tools/risk-reward-calculator`
- `/premium`, `/data-disclaimer`, `/privacy`, `/terms`
- `/sitemap.xml`, `/robots.txt`

API routes:

- `/api/search`
- `/api/quote/[symbol]`
- `/api/chart/[symbol]`
- `/api/news/[symbol]`

`/options` currently returns 404 on production. That is expected.

### Data, cache, and disclosure

- Quotes and summaries are fetched server-side from Yahoo Finance with `cache: "no-store"`.
- Quote/chart/news APIs send `Cache-Control: public, s-maxage=60, stale-while-revalidate=60`.
- Search is cached for 300 seconds.
- Stock pages are `force-dynamic`.
- Live `/stock/AAPL` on 2026-12-26 showed source, quote time `Dec 24, 2026, 1:00 PM EST`, delay `15 min delay`, and the educational-use disclaimer. The US cash session was closed after the Christmas holiday.
- Footer, `/data-disclaimer`, `/privacy`, and `/terms` exist.
- Source labeling can vary by quote payload (`Yahoo Finance` vs `quoteSourceName` such as `Nasdaq Real Time Price`) while delay still reports `15 min delay`. That is a trust-copy issue to keep in mind, not a Milestone 1 rewrite.

### Charting

`StockChartEnhanced` supports line/candle, ranges from 1D through Max plus custom dates, intervals, log/% scales, SMA/EMA/Bollinger/RSI/MACD, compare tickers, fullscreen, local layout save, CSV/JSON export, and retry/error handling. This is reusable for later payoff charts only if the bundle cost is justified. Milestone 1 calculators should start with an accessible SVG/table payoff, not the full stock-chart bundle.

### Existing calculators

`/tools/position-size-calculator` and `/tools/risk-reward-calculator` are the closest product pattern:

- server page with metadata, JSON-LD, education, and disclaimer
- client calculator with labeled inputs and result cards
- no live market-data dependency
- IEEE `Number` math inside the component, no extracted domain module, no unit tests

That UI pattern is reusable. The math pattern is not sufficient for options fixtures.

### Auth, billing, feature flags

There is no authentication, entitlement, billing, or feature-flag system. `/premium` is an interest teaser only. Local watchlists are device-only.

### Deployment and CI

- Production: self-hosted Next standalone behind nginx, Docker deploy script.
- `middleware.ts` handles www→apex 308, HSTS on HTTPS, and basic security headers.
- Preview deployments are not visible from repository metadata.
- Latest `main` Build workflow on 2026-12-06 succeeded.
- CI does **not** currently run `npm test` or `npm run typecheck`, even though both scripts exist.

## 2. Baseline command results

Recorded locally on 2026-12-26 against `c3d7b84`:

| Command | Result |
|---|---|
| `npm ci` | Succeeded. Audit reported dependency advisories. |
| `npm test` | 9 files, 112 tests, all passed |
| `npm run typecheck` | Passed |
| `npm run seo:check` | 29 checks passed |
| `npm run build` | Succeeded, 69 app routes |
| `npm run smoke:prod` | Passed |
| `npm run perf:budget` | All listed routes within budget |
| `npm audit --omit=dev` | 4 vulnerabilities: 1 critical (`next`), 3 high (`nanoid`, `postcss`, `source-map-js`) |

Build notes:

- Compare pages logged `Dynamic server usage` / `no-store fetch` errors while still completing static generation. Quotes on those pages can be empty at build time. This is a pre-existing reliability issue, not introduced by Options Intelligence.
- `next` is pinned to the 14.2 line. A Next 16 upgrade is a breaking change and is out of scope unless separately approved.

## 3. Live site audit

Verified in browser and HTTP:

- Homepage renders the dark shell, search, market hubs, tools, learn, and indicators.
- `/stock/AAPL` renders quote, disclosure, interactive chart, stats, profile, news, related charts.
- Mobile stock page keeps search and chart controls usable; header nav links are hidden below `lg`.
- `/tools/position-size-calculator` works with hypothetical defaults: $10,000 account, 1% risk, $100 entry, $95 stop → 20 shares, $2,000 position, $100 stop loss.
- `/options` is absent.

Regression surfaces for later milestones:

- homepage CSS/cache behavior documented in `RELEASE_SAFETY.md`
- `/stock/[symbol]` quote freshness and chart hydration
- `/tools` calculators
- sitemap/canonical policy
- footer disclosures

## 4. Reusable capabilities

| Capability | Files | Reuse for Options Intelligence |
|---|---|---|
| App shell, header, footer, dark UI | `app/layout.tsx`, `components/Header.tsx`, `components/Footer.tsx`, `app/globals.css` | Keep |
| Tool page template | `app/tools/*`, `components/tools/*`, `lib/tools.ts` | Pattern for calculators |
| Formatters | `lib/format.ts` | Display only; not money math |
| Symbol validation | `lib/symbols.ts`, `lib/symbol.ts` | Later chain routes |
| Quote display/session labels | `lib/quote-display.ts` | Later underlying snapshot labels |
| Chart provider interface | `lib/providers/chart-data-provider.ts` | Precedent for a provider-neutral adapter |
| SEO helpers, sitemap, robots | `lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts`, `scripts/check-seo.mjs` | Extend when routes ship |
| Analytics helper | `lib/analytics.ts` | Optional calculator events after approval |
| Tests and smoke checks | `*.test.ts`, `scripts/smoke-production.mjs` | Extend, do not replace |
| Disclosures | `app/data-disclaimer/page.tsx`, footer | Expand for options methodology |

## 5. Gaps

1. No options routes, domain math, contract types, or methodology page.
2. Existing calculators mix math and UI and use floating-point `Number` parsing.
3. No decimal/fixed-point money policy.
4. No licensed options provider, capability flags, or demo/real data isolation.
5. `yahoo-finance2` includes `yahooFinance.options()`, which must not be wired into public pages.
6. No auth, so journal/watchlist sync/alerts cannot ship yet.
7. No database, which is acceptable for Milestone 1.
8. Header nav is already crowded and hidden on mobile.
9. CI omits unit tests and typecheck.
10. Analytics review doc is stale relative to implemented events.
11. README still describes an older chart component list.
12. Current Yahoo-backed public site has unresolved commercial-data rights. That is a pre-existing business risk and a hard blocker for any live options display.
13. Next.js 14 dependency advisories exist; upgrading is a separate approved project.

## 6. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Using Yahoo options data because it is convenient | Commercial display/redistribution violation | Keep Milestone 1 manual; require written vendor rights before Milestone 2 |
| Treating delayed data as automatically redistributable | OPRA/vendor breach | Written terms before any public chain |
| Copying existing calculator float math | Fixture drift, NaN, rounding errors | Pure domain module, documented precision, golden tests |
| Crowding header nav | Mobile and desktop IA regression | Add one Options link; keep secondary tools under `/options` |
| Building chain/screener before calculators | Unfinished pages, data spend, SEO thinness | Ship Milestone 1 only |
| Annualized yield / “best trade” copy | Misleading performance claims | Ban default annualization and opaque scores |
| Introducing auth/DB too early | Scope and privacy expansion | Defer to Milestone 4 |
| Silent fallback from real to demo data | Fake quotes | Isolated demo namespace, never in production research results |

## 7. Vision vs current architecture

The brief’s long-term platform is compatible with the current app if it stays incremental:

- Keep Next.js App Router, current visual language, `/stock/[symbol]`, and existing tools.
- Add `/options` as a new public hub rather than replacing stock research.
- Put quantitative logic in framework-free modules under `lib/`, matching current `lib/` conventions rather than inventing a new service.
- Defer Redis, a relational database, auth, and billing until a milestone actually needs them.
- Treat licensed options data as a later adapter behind the existing server-only data pattern.

Milestone 1 can ship without new infrastructure. Milestones 2+ cannot ship on the current Yahoo integration.
