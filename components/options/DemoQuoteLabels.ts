import type { QuoteFlag } from "@/lib/options/chain";

export const demoQuoteLabels: Record<QuoteFlag, string> = {
  "unsupported-terms": "Unsupported contract terms",
  "missing-side": "Missing bid or ask",
  "zero-bid": "Zero bid",
  crossed: "Crossed quote",
  wide: "Wide spread",
  "option-time-unusable": "Option time missing or after snapshot",
  "option-stale": "Option quote stale at snapshot",
  "underlying-unusable": "Underlying price or time unavailable",
  "underlying-stale": "Underlying price stale at snapshot",
  unaligned: "Option and underlying times out of sync",
};
