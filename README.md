# ProStockCharts — Stock Charts & Financial Data

A fast, modern stock market dashboard with interactive charts, key statistics, financial metrics, company profiles, and news — powered by Yahoo Finance data. Live at [prostockcharts.com](https://prostockcharts.com).

![Next.js](https://img.shields.io/badge/Next.js-14-black) ![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3-06B6D4) ![License](https://img.shields.io/badge/license-MIT-green)

## Features

- **Market data** — price, change, volume, market cap, quote timestamps, and source delay context
- **Interactive charts** — area and candlestick views with 1D / 5D / 1M / 3M / 6M / 1Y / 5Y ranges (via [TradingView Lightweight Charts](https://github.com/nickvdyck/lightweight-charts))
- **Financial metrics** — revenue, margins, cash flow, analyst targets
- **Company profiles** — sector, industry, HQ, CEO, business summary
- **Latest news** — headline feed per ticker
- **Instant search** — type-ahead search for stocks, ETFs, and indices

No API keys required for market data — data is fetched server-side from Yahoo Finance. Quotes may be delayed depending on the source and exchange; verify important prices with your broker or data provider.

---

## Quick Start (Local Development)

### Prerequisites

- [Node.js](https://nodejs.org/) 22 (matches CI and Docker)
- npm (comes with Node.js)

### 1. Clone the repo

```bash
git clone https://github.com/zrogers010/pro-stock-charts.git
cd pro-stock-charts
```

### 2. Install dependencies

```bash
npm install
```

### 3. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Run the CI checks locally

The [Build workflow](.github/workflows/build.yml) uses Node.js 22 to match the
current Docker image. It runs these checks on pull requests and pushes to
`main` and does not deploy.

```bash
npm ci
npm test
npm run typecheck
npm run seo:check
npm run build
npm run smoke:prod
npm run perf:budget
```

The bundle check measures uncompressed JavaScript and CSS referenced by the
standalone server’s initial route responses. It budgets shared framework and
layout assets separately from route-specific assets, with the synthetic demo
enabled only on its loopback test server. It does not measure deferred chunks,
images, or network transfer time.

CI also runs `npm run smoke:docker`. On a Docker-capable workstation, run it
to test the packaged release image without deploying it.

---

## Production Build (without Docker)

```bash
npm run build
npm start
```

The app will be available on port **3000** by default.

---

## Deploy with Docker

A multi-stage Dockerfile is included for lightweight production images.

### One-command deploy

After a PR is merged, the production host can pull `main`, rebuild the Docker
image, replace the running container, and health-check the homepage with:

```bash
./scripts/deploy-docker.sh
```

The script builds the new image before removing the old container, so a failed
build does not stop the currently running site.

Defaults:

- Branch: `main`
- Image: `prostockcharts:latest`
- Container: `prostockcharts`
- Port mapping: `3000:3000`
- Health check: `http://127.0.0.1:3000/`

Useful overrides:

```bash
HOST_PORT=8080 CONTAINER_PORT=3000 ./scripts/deploy-docker.sh
ENV_FILE=.env.production ./scripts/deploy-docker.sh
NO_CACHE=1 ./scripts/deploy-docker.sh
PULL_LATEST=0 ./scripts/deploy-docker.sh
```

Equivalent npm command:

```bash
npm run deploy:docker
```

### Build the image

```bash
docker build -t prostockcharts .
```

### Run the container

```bash
docker run -p 3000:3000 prostockcharts
```

The app is now live at [http://localhost:3000](http://localhost:3000).

### Environment variables (optional)

| Variable                         | Default   | Description                                      |
| -------------------------------- | --------- | ------------------------------------------------ |
| `PORT`                           | `3000`    | Port the server binds to                         |
| `HOSTNAME`                       | `0.0.0.0` | Host the server binds to                         |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID`  | unset     | Optional Google Analytics measurement ID (create a separate GA4 property for PSC - do not reuse IDs from other sites) |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | unset | Optional Google Search Console verification code |

Example:

```bash
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX ./scripts/deploy-docker.sh
```

For detailed deployment instructions including GA4 setup, domain redirects, and HSTS configuration, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Project Structure

```
├── app/
│   ├── api/                 # Server-side API routes
│   │   ├── chart/[symbol]/  # Historical OHLCV data
│   │   ├── news/[symbol]/   # News feed per symbol
│   │   ├── quote/[symbol]/  # Quote + financial summary
│   │   └── search/          # Ticker search
│   ├── stock/[symbol]/      # Stock detail page
│   ├── layout.tsx           # Root layout
│   ├── page.tsx             # Home page
│   └── globals.css
├── components/
│   ├── Header.tsx           # Sticky header with search
│   ├── SearchBox.tsx        # Type-ahead search component
│   └── StockChart.tsx       # TradingView chart component
├── lib/
│   ├── format.ts            # Number/currency/date formatters
│   └── yahoo.ts             # Yahoo Finance client
├── Dockerfile               # Production Docker build
├── next.config.mjs
├── tailwind.config.ts
└── package.json
```

---

## Tech Stack

- **[Next.js 16](https://nextjs.org/) and [React 19](https://react.dev/)** — App Router, API routes, server components
- **[TailwindCSS](https://tailwindcss.com/)** — Utility-first styling
- **[Lightweight Charts](https://tradingview.github.io/lightweight-charts/)** — Interactive financial charts
- **[yahoo-finance2](https://github.com/nickvdyck/yahoo-finance2)** — Yahoo Finance data (no API key needed)

---

## License

MIT
