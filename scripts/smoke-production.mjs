import { existsSync } from "node:fs";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { createServer } from "node:net";

const requiredRoutes = [
  { path: "/", text: "Free Professional Stock Charts" },
  { path: "/stock/AAPL", text: "AAPL" },
  { path: "/stock/BTC-USD", text: "BTC-USD" },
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
  { path: "/methodology/options", text: "Options Calculator Methodology", verifyCanonical: true },
];
const demoChainPath = "/options/demo/chain";
const demoCalculatorRoutes = [
  { path: `${demoChainPath}/demo-chain-v1/demo-jan18-put-20`, text: "Cash-Secured Put Demo Calculator",
    fixture: ["Demo snapshot inputs", "Original illustrative bid $0.40", "Gross strike collateral $2,000.00", "Breakeven stock price $19.60"] },
  { path: `${demoChainPath}/demo-chain-v1/demo-jan25-call-22`, text: "Covered Call Demo Calculator",
    fixture: ["Demo snapshot inputs", "Original illustrative bid $0.95", "Covered shares 100", "Breakeven stock price $20.05"] },
];

async function getAvailablePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  return address.port;
}

async function waitForServer(baseUrl) {
  const deadline = Date.now() + 15000;
  let lastError;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch (error) {
      lastError = error;
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`Production server did not become ready: ${lastError?.message || "timeout"}`);
}

async function prepareStandaloneRuntime() {
  if (!existsSync(".next/standalone")) {
    throw new Error("Missing .next/standalone. Run `npm run build` before smoke tests.");
  }

  if (!existsSync(".next/static")) {
    throw new Error("Missing .next/static. Run `npm run build` before smoke tests.");
  }

  const runtimeDir = await mkdtemp(join(tmpdir(), "prostockcharts-smoke-"));
  await cp(".next/standalone", runtimeDir, { recursive: true });
  await cp(".next/static", join(runtimeDir, ".next/static"), { recursive: true });

  if (existsSync("public")) {
    await cp("public", join(runtimeDir, "public"), { recursive: true });
  }

  return runtimeDir;
}

async function startProductionServer(runtimeDir, { demo = false } = {}) {
  const port = await getAvailablePort();
  const child = spawn(process.execPath, ["server.js"], {
    cwd: runtimeDir,
    env: {
      ...process.env,
      HOSTNAME: "127.0.0.1",
      NODE_ENV: "production",
      OPTIONS_CHAIN_DEMO: demo ? "1" : "0",
      PORT: String(port),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let output = "";
  child.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });
  child.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });

  child.once("exit", (code) => {
    if (code !== 0 && code !== null) {
      output += `\nserver exited with code ${code}`;
    }
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await waitForServer(baseUrl);
  } catch (error) {
    child.kill();
    throw new Error(`${error.message}\n${output}`);
  }

  return { baseUrl, child };
}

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

async function fetchText(baseUrl, path) {
  const response = await fetch(new URL(path, baseUrl));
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
  assert(text.includes(route.text), `${route.path} did not include expected text: ${route.text}`);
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
    const cssResponse = await fetch(new URL(cssPath, baseUrl));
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

async function run() {
  const externalBaseUrl = process.env.SMOKE_BASE_URL;
  let runtimeDir;
  let child;
  let demoChild;
  let baseUrl = externalBaseUrl;

  try {
    if (!baseUrl) {
      runtimeDir = await prepareStandaloneRuntime();
      const started = await startProductionServer(runtimeDir);
      baseUrl = started.baseUrl;
      child = started.child;
    }

    for (const route of requiredRoutes.slice(1)) {
      await checkRoute(baseUrl, route);
    }

    await checkHomepage(baseUrl);

    if (!externalBaseUrl) {
      for (const path of [demoChainPath, ...demoCalculatorRoutes.map((route) => route.path)]) {
        const disabled = await fetchText(baseUrl, path);
        assert(disabled.response.status === 404 && !disabled.text.includes("DEMO-ONLY"), `${path} must be off by default`);
      }
      const sitemap = await fetchText(baseUrl, "/sitemap.xml");
      assert(sitemap.response.ok && !sitemap.text.includes(demoChainPath), "The demo chain must not enter the sitemap");

      const demo = await startProductionServer(runtimeDir, { demo: true });
      demoChild = demo.child;
      const enabled = await fetchText(demo.baseUrl, demoChainPath);
      assert(enabled.response.ok, "The opted-in demo chain did not render");
      assert(/<meta name="robots" content="noindex, nofollow"/.test(enabled.text), "The demo chain must not be indexable");
      const visible = getVisibleText(enabled.text);
      for (const expected of ["Demo only — not market data.", "DEMO-ONLY", "Crossed quote", "Gross strike collateral $2,000.00", "Breakeven stock price $19.60"]) {
        assert(visible.includes(expected), `Demo chain did not render: ${expected}`);
      }
      assert(enabled.text.includes(`href="${demoCalculatorRoutes[0].path}"`), "Eligible demo contract is missing the calculator link");

      for (const route of demoCalculatorRoutes) {
        const shown = await fetchText(demo.baseUrl, route.path);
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
        const blocked = await fetchText(demo.baseUrl, path);
        assert(blocked.response.status === 404, `${path} must not allow a calculator handoff`);
      }
      const returned = await fetchText(demo.baseUrl, `${demoChainPath}?snapshot=demo-chain-v1&contract=demo-jan25-call-22`);
      assert(returned.text.includes(`href="${demoCalculatorRoutes[1].path}"`) &&
        getVisibleText(returned.text).includes("Demo contract: $22.00 call · 2030-01-25"),
      "The chain did not restore the validated returning contract");
    }

    console.log(`Production smoke checks passed against ${baseUrl}`);
  } finally {
    if (demoChild) demoChild.kill();
    if (child) child.kill();
    if (runtimeDir) await rm(runtimeDir, { recursive: true, force: true });
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
