#!/usr/bin/env node
import { rm } from "node:fs/promises";
import { prepareStandaloneRuntime, startProductionServer } from "./standalone-test-server.mjs";

const sharedMaxKiB = 505;
const budgets = [
  { route: "/", maxKiB: 25 },
  { route: "/indicators", maxKiB: 25 },
  { route: "/indicators/rsi", maxKiB: 25 },
  { route: "/stock/AAPL", maxKiB: 90 },
  { route: "/tools", maxKiB: 25 },
  { route: "/tools/position-size-calculator", maxKiB: 40 },
  { route: "/tools/risk-reward-calculator", maxKiB: 40 },
  { route: "/options", maxKiB: 25 },
  { route: "/options/calculators/cash-secured-put", maxKiB: 40 },
  { route: "/options/calculators/covered-call", maxKiB: 40 },
  { route: "/options/calculators/position-size", maxKiB: 40 },
  { route: "/options/calculators/roll", maxKiB: 40 },
  { route: "/options/calculators/wheel", maxKiB: 40 },
  { route: "/options/demo/chain", maxKiB: 40 },
  { route: "/options/demo/screener", maxKiB: 25 },
  { route: "/options/demo/chain/demo-chain-v1/demo-jan18-put-20", maxKiB: 40 },
];

// Count emitted JS and CSS referenced by the initial HTML, not lazy chunks or
// legacy noModule scripts. Next.js 16 no longer emits app-build-manifest.json.
function getAssets(html) {
  const assets = new Set();
  for (const [tag, name] of html.matchAll(/<(script|link)\b[^>]*>/gi)) {
    if (name === "script" && /\snomodule\b/i.test(tag)) continue;
    const asset = tag.match(/\s(?:src|href)="(\/_next\/static\/[^"]+\.(?:js|css))"/)?.[1];
    if (asset) assets.add(asset);
  }
  // Streamed routes can announce their JS in the serialized client references.
  for (const [, asset] of html.matchAll(/\\"(static\/chunks\/[\w./%[\]()-]+\.js)\\"/g)) {
    assets.add(`/_next/${asset}`);
  }
  if (![...assets].some((file) => file.endsWith(".js")) ||
      ![...assets].some((file) => file.endsWith(".css"))) {
    throw new Error("Initial HTML is missing JavaScript or CSS assets");
  }
  return assets;
}

let runtimeDir;
let child;
let failed = false;
try {
  runtimeDir = await prepareStandaloneRuntime();
  const started = await startProductionServer(runtimeDir, { demo: true });
  child = started.child;
  const { baseUrl } = started;
  const assetSizes = new Map();

  async function getAssetSize(asset) {
    if (!assetSizes.has(asset)) {
      const response = await fetch(new URL(asset, baseUrl));
      if (!response.ok) throw new Error(`${asset} returned ${response.status}`);
      assetSizes.set(asset, (await response.arrayBuffer()).byteLength);
    }
    return assetSizes.get(asset);
  }

  function report(label, kib, maxKiB) {
    const detail = `${label}: ${kib.toFixed(1)} KiB / ${maxKiB} KiB`;
    if (kib > maxKiB) {
      console.error(`FAIL ${detail}`);
      failed = true;
    } else {
      console.log(`PASS ${detail}`);
    }
  }

  const pages = [];
  for (const budget of budgets) {
    const response = await fetch(new URL(budget.route, baseUrl), { redirect: "error" });
    if (!response.ok) throw new Error(`${budget.route} returned ${response.status}`);
    pages.push({ ...budget, assets: getAssets(await response.text()) });
  }

  const sharedAssets = new Set([...pages[0].assets].filter((asset) =>
    pages.every((page) => page.assets.has(asset))
  ));
  if (!sharedAssets.size) throw new Error("No shared initial client assets found");

  async function sumKiB(assets) {
    const sizes = await Promise.all(assets.map(getAssetSize));
    return sizes.reduce((sum, bytes) => sum + bytes, 0) / 1024;
  }

  report("Shared initial assets", await sumKiB([...sharedAssets]), sharedMaxKiB);
  for (const { route, assets, maxKiB } of pages) {
    const routeAssets = [...assets].filter((asset) => !sharedAssets.has(asset));
    report(route, await sumKiB(routeAssets), maxKiB);
  }
} catch (error) {
  console.error(error.message);
  failed = true;
} finally {
  if (child) child.kill();
  if (runtimeDir) await rm(runtimeDir, { recursive: true, force: true });
}

if (failed) process.exitCode = 1;
