import type { Metadata } from "next";
import { canonicalPath, defaultOgImage } from "@/lib/seo";

export const optionsHub = "/options";
export const calculatorIndex = "/options/calculators";
export const methodologyPath = "/methodology/options";

export const calculatorPages = {
  put: {
    path: `${calculatorIndex}/cash-secured-put`,
    title: "Cash-Secured Put Calculator",
    description: "Estimate gross cash collateral, premium, breakeven, and downside at expiration for a hypothetical short put.",
  },
  call: {
    path: `${calculatorIndex}/covered-call`,
    title: "Covered Call Calculator",
    description: "Model a short call against shares you set aside. Compare combined expiration P/L with holding the shares alone.",
  },
  roll: {
    path: `${calculatorIndex}/roll`,
    title: "Options Roll Calculator",
    description: "Separate the cash flow of a hypothetical short-option roll from realized P/L on the option you close.",
  },
  size: {
    path: `${calculatorIndex}/position-size`,
    title: "Options Collateral Sizing Calculator",
    description: "Estimate the whole cash-secured put or covered call contracts that hypothetical cash or uncommitted shares can support.",
  },
  wheel: {
    path: `${calculatorIndex}/wheel`,
    title: "Options Wheel Simulator",
    description: "Simulate one cash-secured put and a covered call if assigned. See what happens to your cash and shares at each expiration.",
  },
} as const;

export const optionsPages = [
  optionsHub, calculatorIndex, ...Object.values(calculatorPages).map(({ path }) => path), methodologyPath,
];

export function optionsMetadata(path: string, title: string, description: string): Metadata {
  const canonical = canonicalPath(path);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { type: "website", title, description, url: canonical, images: [defaultOgImage] },
    twitter: { card: "summary_large_image", title, description, images: [defaultOgImage] },
  };
}
