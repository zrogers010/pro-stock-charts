import { formatUsd } from "@/lib/options/presentation";

type Props = {
  strike: { price: bigint; at: bigint; below: bigint; above: bigint };
  atZero: bigint;
  lastScenario: bigint;
};

const zero = BigInt(0);

export default function PayoffChart({ strike, atZero, lastScenario }: Props) {
  const beyondStrike = strike.price + (strike.price / BigInt(4) || BigInt(1));
  const lastPrice = lastScenario > beyondStrike ? lastScenario : beyondStrike;
  const values = [zero, atZero, strike.at, strike.below, strike.above].sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
  const low = values[0];
  const high = values[values.length - 1];
  const width = 560;
  const height = 180;
  const x = (n: bigint) => 12 + Number(n) / Number(lastPrice) * (width - 24);
  const y = (n: bigint) => high === low ? height / 2 : 12 + Number(high - n) / Number(high - low) * (height - 24);
  const strikeX = x(strike.price);
  const jump = strike.below !== strike.above;
  const openValue = strike.at === strike.below ? strike.above : strike.below;

  return (
    <figure className="space-y-2">
      <div className="flex flex-wrap justify-between gap-x-4 text-xs text-zinc-300" aria-hidden="true">
        <span>Position P/L (USD)</span>
        <span>{formatUsd(low, true)} to {formatUsd(high, true)}</span>
      </div>
      {/* The scenario table supplies exact accessible values and the figure caption explains the lines. */}
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false"
        className="block h-auto w-full rounded-xl border border-zinc-800 bg-zinc-950">
        <line x1="12" x2={width - 12} y1={y(zero)} y2={y(zero)} stroke="#a1a1aa" strokeDasharray="5 5" />
        <line x1={strikeX} x2={strikeX} y1="8" y2={height - 8} stroke="#71717a" strokeDasharray="3 5" />
        <path
          d={`M ${x(zero)} ${y(atZero)} L ${strikeX} ${y(strike.below)} M ${strikeX} ${y(strike.above)} L ${x(lastPrice)} ${y(strike.above)}`}
          fill="none" stroke="#60a5fa" strokeWidth="2" vectorEffect="non-scaling-stroke"
        />
        {jump && <circle cx={strikeX} cy={y(openValue)} r="4" fill="#09090b" stroke="#60a5fa" strokeWidth="2" />}
        <circle cx={strikeX} cy={y(strike.at)} r="4" fill="#60a5fa" />
      </svg>
      <div className="flex flex-wrap justify-between gap-x-4 text-xs text-zinc-300" aria-hidden="true">
        <span>{formatUsd(zero)} stock price</span>
        <span>{formatUsd(lastPrice)} stock price at expiration</span>
      </div>
      <figcaption className="text-sm leading-relaxed text-zinc-400">
        The horizontal dashed line is zero P/L. The vertical dashed line marks the {formatUsd(strike.price)} strike.
        {jump && " The assignment fee creates a jump: the filled dot is P/L at the strike; the open dot is the limit on the assigned side."}
      </figcaption>
    </figure>
  );
}
