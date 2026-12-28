import { rm } from "node:fs/promises";
import { get } from "node:http";
import { prepareStandaloneRuntime, startProductionServer } from "./standalone-test-server.mjs";

const requiredRoutes = [
  { path: "/", text: "Free Professional Stock Charts" },
  { path: "/stock/AAPL", text: "Read the AAPL trend first", visible: true },
  { path: "/stock/BTC-USD", text: "Read the BTC-USD trend first", visible: true },
  { path: "/stocks/aapl-chart", text: "AAPL", verifyCanonical: true },
  { path: "/data-disclaimer", text: "Data Disclaimer" },
  { path: "/market-movers", text: "Stock Market Movers" },
  { path: "/compare", text: "Stock and ETF Comparisons" },
  { path: "/compare/spy-vs-qqq", text: "SPY vs QQQ Comparison" },
  { path: "/tools", text: "Market Research Tools" },
  { path: "/tools/position-size-calculator", text: "Position Size Calculator" },
  { path: "/tools/risk-reward-calculator", text: "Risk Reward Calculator" },
  { path: "/premium", text: "Premium Research Workflows" },
  { path: "/options", text: "Options Intelligence", verifyCanonical: true },
  { path: "/options/calculators", text: "Options Calculators", verifyCanonical: true },
  { path: "/options/calculators/cash-secured-put", text: "Cash-Secured Put Calculator", verifyCanonical: true, breakeven: "$19.60" },
  { path: "/options/calculators/covered-call", text: "Covered Call Calculator", verifyCanonical: true, breakeven: "$48.80" },
  { path: "/options/calculators/roll", text: "Options Roll Calculator", verifyCanonical: true,
    fixture: ["Net roll cash flow +$50.00", "Realized P/L on old option −$150.00", "New opening credit (gross) $300.00"] },
  { path: "/options/calculators/position-size", text: "Options Collateral Sizing Calculator", verifyCanonical: true,
    fixture: ["Gross strike collateral required $4,000.00", "Maximum whole contracts after opening fees 2",
      "Cash left after collateral and opening fees $498.00"] },
  { path: "/options/calculators/wheel", text: "Options Wheel Simulator", verifyCanonical: true,
    fixture: ["Gross put collateral (before fees) $2,000.00", "Days holding shares after put assignment 21",
      "Modeled realized P/L +$288.00", "Total modeled episode P/L +$288.00"] },
  { path: "/methodology/options", text: "Options Calculator Methodology", verifyCanonical: true },
];
const demoChainPath = "/options/demo/chain";
const demoScreenerPath = "/options/demo/screener";
const demoCalculatorRoutes = [
  { path: `${demoChainPath}/demo-chain-v1/demo-jan18-put-20`, text: "Cash-Secured Put Demo Calculator",
    fixture: ["Demo snapshot inputs", "Original illustrative bid $0.40", "Gross strike collateral $2,000.00", "Breakeven stock price $19.60"] },
  { path: `${demoChainPath}/demo-chain-v1/demo-jan25-call-22`, text: "Covered Call Demo Calculator",
    fixture: ["Demo snapshot inputs", "Original illustrative bid $0.95", "Covered shares 100", "Breakeven stock price $20.05"] },
];

function getVisibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function request(baseUrl, path) {
  try {
    return await fetch(new URL(path, baseUrl), { redirect: "manual", signal: AbortSignal.timeout(15000) });
  } catch (error) {
    throw new Error(`Could not read ${path}: ${error.cause?.code ?? error.name}`);
  }
}

async function fetchText(baseUrl, path) {
  const response = await request(baseUrl, path);
  const text = await response.text();
  return { response, text };
}

async function checkRoute(baseUrl, route) {
  const { response, text } = await fetchText(baseUrl, route.path);

  assert(response.ok, `${route.path} returned ${response.status}`);
  assert(
    response.headers.get("content-type")?.includes("text/html"),
    `${route.path} did not return HTML`
  );
  const content = route.visible ? getVisibleText(text) : text;
  assert(content.includes(route.text), `${route.path} did not include expected text: ${route.text}`);
  if (route.verifyCanonical) {
    assert(text.includes(`rel="canonical" href="https://prostockcharts.com${route.path}"`),
      `${route.path} did not include its canonical URL`);
  }
  const fixture = route.fixture ?? (route.breakeven ? [`Breakeven stock price ${route.breakeven}`] : null);
  if (fixture) {
    const visible = getVisibleText(text);
    assert(visible.includes("Hypothetical example"), `${route.path} did not label its example`);
    for (const expected of fixture) {
      assert(visible.includes(expected), `${route.path} did not render fixture: ${expected}`);
    }
  }

  return { response, text };
}

async function checkHomepage(baseUrl) {
  const { response, text: html } = await checkRoute(baseUrl, requiredRoutes[0]);
  assert(response.headers.get("x-content-type-options") === "nosniff", "Homepage is missing the nosniff header");
  assert(response.headers.get("x-frame-options") === "DENY", "Homepage is missing frame protection");
  assert(
    response.headers.get("referrer-policy") === "strict-origin-when-cross-origin",
    "Homepage is missing its referrer policy"
  );
  const cssPaths = [...html.matchAll(/href="([^"]*\/_next\/static\/css\/[^"]+\.css)"/g)].map(
    (match) => match[1]
  );

  assert(cssPaths.length > 0, "Homepage did not include a Next CSS asset");
  assert(html.includes("critical-shell-styles"), "Homepage is missing critical shell styles");
  assert(
    response.headers.get("cache-control")?.includes("s-maxage=300"),
    "Homepage should revalidate every 300 seconds"
  );

  for (const cssPath of new Set(cssPaths)) {
    const cssResponse = await request(baseUrl, cssPath);
    const css = await cssResponse.text();

    assert(cssResponse.ok, `CSS asset ${cssPath} returned ${cssResponse.status}`);
    assert(
      cssResponse.headers.get("content-type")?.includes("text/css"),
      `CSS asset ${cssPath} did not return text/css`
    );
    assert(css.includes("--tw-"), `CSS asset ${cssPath} does not look like Tailwind output`);
    assert(
      css.includes("background-color:#09090b") || html.includes("background:#09090b"),
      "Dark shell background was not found in CSS or critical styles"
    );
  }

  const visibleText = getVisibleText(html);
  const rawScriptMarkers = [
    "self.__next_f",
    "window.__next_f",
    "application/ld+json",
    "\"@context\"",
    "dangerouslySetInnerHTML",
  ];

  for (const marker of rawScriptMarkers) {
    assert(!visibleText.includes(marker), `Homepage visible text includes raw script marker: ${marker}`);
  }
}

async function checkRequestRouting(baseUrl) {
  const redirect = await request(baseUrl, "/stock/aapl");
  const location = redirect.headers.get("location");
  assert(
    redirect.status === 308 && location && new URL(location, baseUrl).pathname === "/stock/AAPL",
    "Lowercase stock URLs must permanently redirect to the canonical route"
  );

  const chart = await request(baseUrl, "/api/chart/AAPL?interval=invalid");
  assert(chart.status === 400 && (await chart.json()).error === "Invalid interval",
    "Chart validation did not reject an invalid interval");
}

async function checkWwwRedirect(baseUrl) {
  const { status, headers } = await new Promise((resolve, reject) => {
    get(new URL("/options?source=smoke", baseUrl), {
      headers: { Host: "www.prostockcharts.com", "X-Forwarded-Proto": "https" },
      signal: AbortSignal.timeout(15000),
    }, (response) => {
      response.resume();
      resolve({ status: response.statusCode, headers: response.headers });
    }).on("error", reject);
  });
  assert(status === 308 && headers.location === "https://prostockcharts.com/options?source=smoke",
    "The www redirect must use the public origin and preserve its path and query");
  assert(headers["strict-transport-security"], "The www redirect must include HSTS");
}

async function checkDemo(baseUrl, expectedEnabled) {
  const sitemap = await fetchText(baseUrl, "/sitemap.xml");
  assert(sitemap.response.ok && !sitemap.text.includes("/options/demo/"), "Demo routes must not enter the sitemap");
  const hub = await fetchText(baseUrl, "/options");
  assert(hub.response.ok && !hub.text.includes("/options/demo/"), "The public options hub must not link to demo routes");

  if (!expectedEnabled) {
    for (const path of [demoChainPath, demoScreenerPath, ...demoCalculatorRoutes.map((route) => route.path)]) {
      const { response, text } = await fetchText(baseUrl, path);
      assert(response.status === 404 && !text.includes("DEMO-ONLY"),
        `${path} must be off (expected 404; got ${response.status})`);
    }
    return;
  }

  const enabled = await fetchText(baseUrl, demoChainPath);
  assert(enabled.response.ok, `The opted-in demo chain did not render (${enabled.response.status})`);
  assert(/<meta name="robots" content="noindex, nofollow"/.test(enabled.text), "The demo chain must not be indexable");
  const visible = getVisibleText(enabled.text);
  for (const expected of ["Demo only — not market data.", "DEMO-ONLY", "Crossed quote", "Gross strike collateral $2,000.00", "Breakeven stock price $19.60"]) {
    assert(visible.includes(expected), `Demo chain did not render: ${expected}`);
  }
  assert(enabled.text.includes(`href="${demoCalculatorRoutes[0].path}"`), "Eligible demo contract is missing the calculator link");
  const comparison = enabled.text.match(/<section\b[^>]*aria-labelledby="demo-expiration-comparison"[^>]*>([\s\S]*?)<\/section>/);
  assert(comparison, "The synthetic expiration comparison did not render");
  const comparisonText = getVisibleText(comparison[1]);
  for (const expected of [
    "2030-01-18 $20.00 put", "2030-01-25 $20.00 put",
    "Gross strike collateral $2,000.00 $2,000.00",
    "Breakeven stock price $19.60 $19.35",
    "Expiration P/L at this price +$40.00 +$65.00",
  ]) {
    assert(comparisonText.includes(expected), `Demo comparison did not render: ${expected}`);
  }
  const shared = await fetchText(baseUrl, `${demoChainPath}?comparison=call&price=25`);
  assert(shared.response.ok && getVisibleText(shared.text).includes("Expiration P/L at this price +$160.00 +$195.00"),
    "A shared comparison must restore the strategy and scenario price");

  const screened = await fetchText(baseUrl, `${demoScreenerPath}?right=call&expiry=2030-01-25&maxSpread=10`);
  const screenedText = getVisibleText(screened.text);
  assert(screened.response.ok && /<meta name="robots" content="noindex, nofollow"/.test(screened.text), "The synthetic screener must render only as a non-indexable demo");
  for (const expected of ["Matched 1 of 2 synthetic contracts", "Wide spread: 1", "Event coverage: unknown", "−$325.00"]) {
    assert(screenedText.includes(expected), `Synthetic screener did not render: ${expected}`);
  }
  assert(screened.text.includes(`href="${demoCalculatorRoutes[1].path}"`) &&
    !screened.text.includes(`href="${demoChainPath}/demo-chain-v1/demo-jan25-call-23"`),
  "The screener must link eligible contracts only");
  const invalidFilter = await fetchText(baseUrl, `${demoScreenerPath}?right=put&right=call`);
  assert(invalidFilter.response.ok && getVisibleText(invalidFilter.text).includes("Correct the filters above to see results."),
    "Duplicate filters must not silently broaden screener results");

  for (const route of demoCalculatorRoutes) {
    const shown = await fetchText(baseUrl, route.path);
    const text = getVisibleText(shown.text);
    assert(shown.response.ok && text.includes(route.text) && text.includes("Demo only — not market data."), `${route.path} did not render its labeled demo`);
    assert(/<meta name="robots" content="noindex, nofollow"/.test(shown.text), `${route.path} must not be indexable`);
    for (const expected of route.fixture) {
      assert(text.includes(expected), `${route.path} did not render: ${expected}`);
    }
  }
  for (const path of [
    `${demoChainPath}/demo-chain-v0/demo-jan18-put-20`,
    `${demoChainPath}/demo-chain-v1/demo-jan18-put-21`,
    `${demoChainPath}/demo-chain-v1/demo-jan18-put-22-adjusted`,
    `${demoChainPath}/demo-chain-v1/not-a-contract`,
  ]) {
    const blocked = await fetchText(baseUrl, path);
    assert(blocked.response.status === 404, `${path} must not allow a calculator handoff`);
  }
  const returned = await fetchText(baseUrl, `${demoChainPath}?snapshot=demo-chain-v1&contract=demo-jan25-call-22`);
  assert(returned.response.ok && returned.text.includes(`href="${demoCalculatorRoutes[1].path}"`) &&
    getVisibleText(returned.text).includes("Demo contract: $22.00 call · 2030-01-25"),
  "The chain did not restore the validated returning contract");
}

async function checkPublicRoutes(baseUrl) {
  for (const route of requiredRoutes.slice(1)) {
    await checkRoute(baseUrl, route);
  }
  await checkHomepage(baseUrl);
  await checkRequestRouting(baseUrl);
}

async function run() {
  const externalBaseUrl = process.env.SMOKE_BASE_URL;
  const demoExpectation = process.env.SMOKE_EXPECT_DEMO ?? "0";
  assert(["0", "1"].includes(demoExpectation), "SMOKE_EXPECT_DEMO must be 0 or 1");

  if (externalBaseUrl) {
    const demoEnabled = demoExpectation === "1";
    await checkDemo(externalBaseUrl, demoEnabled);
    await checkPublicRoutes(externalBaseUrl);
    console.log(`Production smoke checks passed against ${externalBaseUrl} (demo ${demoEnabled ? "on" : "off"})`);
    return;
  }

  const runtimeDir = await prepareStandaloneRuntime();
  let child;
  let demoChild;
  try {
    const production = await startProductionServer(runtimeDir);
    child = production.child;
    await checkPublicRoutes(production.baseUrl);
    await checkWwwRedirect(production.baseUrl);
    await checkDemo(production.baseUrl, false);

    const demo = await startProductionServer(runtimeDir, { demo: true });
    demoChild = demo.child;
    await checkDemo(demo.baseUrl, true);
    console.log(`Production smoke checks passed against ${production.baseUrl} (demo off and on)`);
  } finally {
    if (demoChild) demoChild.kill();
    if (child) child.kill();
    await rm(runtimeDir, { recursive: true, force: true });
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
