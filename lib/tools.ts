import { calculatorPages } from "./options/pages";

export type ResearchTool = {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  category: string;
  href: string;
};

export const researchTools: ResearchTool[] = [
  {
    slug: "position-size-calculator",
    title: "Position Size Calculator",
    shortTitle: "Position Size",
    description:
      "Estimate shares, units, and capital at risk from account size, risk percentage, entry price, and stop price.",
    category: "Risk planning",
    href: "/tools/position-size-calculator",
  },
  {
    slug: "risk-reward-calculator",
    title: "Risk Reward Calculator",
    shortTitle: "Risk Reward",
    description:
      "Compare planned risk and potential reward from entry price, stop price, target price, and position size.",
    category: "Trade planning",
    href: "/tools/risk-reward-calculator",
  },
  {
    slug: "cash-secured-put",
    title: calculatorPages.put.title,
    shortTitle: "Cash-Secured Put",
    description: calculatorPages.put.description,
    category: "Options research",
    href: calculatorPages.put.path,
  },
  {
    slug: "covered-call",
    title: calculatorPages.call.title,
    shortTitle: "Covered Call",
    description: calculatorPages.call.description,
    category: "Options research",
    href: calculatorPages.call.path,
  },
  {
    slug: "roll",
    title: calculatorPages.roll.title,
    shortTitle: "Options Roll",
    description: calculatorPages.roll.description,
    category: "Options research",
    href: calculatorPages.roll.path,
  },
  {
    slug: "options-position-size",
    title: calculatorPages.size.title,
    shortTitle: "Options Collateral",
    description: calculatorPages.size.description,
    category: "Options research",
    href: calculatorPages.size.path,
  },
  {
    slug: "options-wheel",
    title: calculatorPages.wheel.title,
    shortTitle: "Options Wheel",
    description: calculatorPages.wheel.description,
    category: "Options research",
    href: calculatorPages.wheel.path,
  },
];
