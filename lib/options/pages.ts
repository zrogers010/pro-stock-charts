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
} as const;

export const optionsPages = [
  optionsHub, calculatorIndex, calculatorPages.put.path, calculatorPages.call.path, methodologyPath,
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
