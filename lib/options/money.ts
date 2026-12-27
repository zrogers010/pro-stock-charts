/** All USD amounts use units of $0.0001; no rounding occurs in the domain. */
export const USD_SCALE = BigInt(10_000);

export type Fraction = {
  numerator: bigint;
  denominator: bigint;
};

/** Decimal inputs have at most nine whole and four fractional digits. */
export function parseUsd(value: string): bigint | null {
  if (typeof value !== "string" || value.length > 14) return null;
  const match = /^(?:(\d{1,9})(?:\.(\d{1,4}))?|\.(\d{1,4}))$/.exec(value);
  if (!match || match[0] !== value) return null;

  const whole = BigInt(match[1] ?? "0");
  const fraction = BigInt((match[2] ?? match[3] ?? "").padEnd(4, "0"));
  return whole * USD_SCALE + fraction;
}
