import { parseUsd, USD_SCALE, type Fraction } from "./money";

const zero = BigInt(0);
const one = BigInt(1);
const hundred = BigInt(100);
const grouped = new Intl.NumberFormat("en-US");

function decimal(numerator: bigint, denominator: bigint, minPlaces: number) {
  const absolute = numerator < zero ? -numerator : numerator;
  const scaled = absolute * USD_SCALE;
  const remainder = scaled % denominator;
  const rounded = scaled / denominator + (remainder * BigInt(2) >= denominator ? one : zero);
  const whole = grouped.format(rounded / USD_SCALE);
  const fraction = (rounded % USD_SCALE).toString().padStart(4, "0").replace(/0+$/, "").padEnd(minPlaces, "0");
  return {
    display: fraction ? `${whole}.${fraction}` : whole,
    negative: numerator < zero && rounded !== zero,
    approximate: remainder !== zero,
  };
}

export function formatUsd(ticks: bigint, signed = false, denominator = one) {
  const { display, negative, approximate } = decimal(ticks, denominator * USD_SCALE, 2);
  return `${approximate ? "≈" : ""}${negative ? "−" : signed && ticks > zero ? "+" : ""}$${display}`;
}

export function formatRatio({ numerator, denominator }: Fraction) {
  const { display, negative, approximate } = decimal(numerator * hundred, denominator, 0);
  return `${approximate ? "≈" : ""}${negative ? "−" : ""}${display}%`;
}

function toInput(ticks: bigint) {
  const whole = ticks / USD_SCALE;
  const fraction = (ticks % USD_SCALE).toString().padStart(4, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}

const maxPrice = BigInt("9999999999999");

/** Include zero, the strike, the user's scenario, and a range around their reference. */
export function scenarioGrid(strike: string, reference: string, custom: string) {
  // The domain reports invalid base inputs; don't manufacture a fallback price in the chart.
  const anchor = parseUsd(reference);
  if (anchor === null) return [custom];
  const examples = [0, 70, 80, 90, 100, 110, 120, 130]
    .map((percent) => anchor * BigInt(percent) / hundred)
    .filter((ticks) => ticks <= maxPrice)
    .map(toInput);
  return [custom, strike, ...examples];
}
