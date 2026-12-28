import { assessDemoQuote, type DemoChainSnapshot, type QuoteFlag } from "./chain";
import { analyzeDemoContract } from "./demo-payoff";
import { parseUsd, USD_SCALE } from "./money";

type SearchParams = Record<string, string | string[] | undefined>;
type CountKey = "minVolume" | "minInterest" | "maxSpread";

const limits = { minVolume: 999_999_999, minInterest: 999_999_999, maxSpread: 25 } as const;
const pageSize = 10;

function boundedInt(value: SearchParams[string], max: number, min = 0) {
  if (typeof value !== "string" || !/^[0-9]{1,9}$/.test(value) || /\D/.test(value)) return null;
  const parsed = Number(value);
  return parsed < min || parsed > max ? null : parsed;
}

export function readDemoScreen(snapshot: DemoChainSnapshot, params: SearchParams) {
  const expiries = Array.from(new Set(snapshot.contracts.map(({ expiry }) => expiry))).sort();
  const errors: Partial<Record<CountKey | "expiry" | "right", string>> = {};
  function count(key: CountKey) {
    const raw = params[key];
    if (raw === "" || raw === undefined) return null;
    const parsed = boundedInt(raw, limits[key]);
    if (parsed === null) errors[key] = `Enter a whole number from 0 to ${limits[key].toLocaleString("en-US")}.`;
    return parsed;
  }
  const { expiry, right } = params;
  const validExpiry = typeof expiry === "string" && expiries.includes(expiry) ? expiry : "";
  if (expiry !== undefined && expiry !== "" && !validExpiry) errors.expiry = "Select an expiration from this snapshot.";
  if (right !== undefined && right !== "put" && right !== "call") errors.right = "Select one of the two supported strategies.";
  return {
    expiries,
    errors,
    right: right === "call" ? "call" as const : "put" as const,
    expiry: validExpiry,
    minVolume: count("minVolume"),
    minInterest: count("minInterest"),
    maxSpread: count("maxSpread"),
    requestedPage: boundedInt(params.page, 999, 1) ?? 1,
  };
}

type DemoScreen = ReturnType<typeof readDemoScreen>;

export function demoScreenQuery(filters: DemoScreen, page = 1) {
  const query = new URLSearchParams({ right: filters.right });
  if (filters.expiry) query.set("expiry", filters.expiry);
  for (const key of ["minVolume", "minInterest", "maxSpread"] as const) {
    if (filters[key] !== null) query.set(key, String(filters[key]));
  }
  if (page > 1) query.set("page", String(page));
  return query.toString();
}

type Analysis = NonNullable<ReturnType<typeof analyzeDemoContract>>;
type ScreenRow = Analysis & {
  stressProfitLoss: bigint;
  spread: NonNullable<ReturnType<typeof assessDemoQuote>["spreadRatio"]>;
};

/** Match explicit filters, never infer liquidity from unknown observations or rank by return. */
export function screenDemoChain(snapshot: DemoChainSnapshot, filters: DemoScreen) {
  const anchor = parseUsd(snapshot.underlying.price ?? "");
  const stressPrice = anchor === null ? null : anchor * BigInt(4) / BigInt(5);
  const stressInput = stressPrice === null ? "" : `${stressPrice / USD_SCALE}.${String(stressPrice % USD_SCALE).padStart(4, "0")}`;
  const matches: ScreenRow[] = [];
  const flags: Partial<Record<QuoteFlag, number>> = {};
  const counts = { considered: 0, quoteBlocked: 0, liquidityUnknown: 0, outsideFilters: 0, payoffUnavailable: 0 };
  if (!Object.keys(filters.errors).length) {
    for (const contract of snapshot.contracts) {
      if (contract.right !== filters.right || (filters.expiry && contract.expiry !== filters.expiry)) continue;
      counts.considered++;
      const { flags: quoteFlags, spreadRatio } = assessDemoQuote(snapshot, contract);
      if (quoteFlags.length || !spreadRatio) {
        counts.quoteBlocked++;
        for (const flag of quoteFlags) flags[flag] = (flags[flag] ?? 0) + 1;
        continue;
      }
      const { volume, openInterest } = contract.quote;
      if ((filters.minVolume !== null && volume === null) || (filters.minInterest !== null && openInterest === null)) {
        counts.liquidityUnknown++;
        continue;
      }
      if ((filters.minVolume !== null && volume !== null && volume < filters.minVolume) ||
        (filters.minInterest !== null && openInterest !== null && openInterest.count < filters.minInterest) ||
        (filters.maxSpread !== null && spreadRatio.numerator * BigInt(100) > spreadRatio.denominator * BigInt(filters.maxSpread))) {
        counts.outsideFilters++;
        continue;
      }
      const analysis = analyzeDemoContract(snapshot, contract.id, stressInput);
      const stress = analysis?.data.scenarios.find(({ price }) => price === stressPrice);
      if (!analysis || !stress) {
        counts.payoffUnavailable++;
        continue;
      }
      matches.push({ ...analysis, spread: spreadRatio, stressProfitLoss: stress.profitLoss });
    }
  }
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(filters.requestedPage, pages);
  return { rows: matches.slice((page - 1) * pageSize, page * pageSize),
    matched: matches.length, page, pages, counts, flags, stressPrice };
}
