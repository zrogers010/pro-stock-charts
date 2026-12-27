import { calculatorIndex, calculatorPages } from "@/lib/options/pages";
import type { ReactNode } from "react";
import { MethodologyLink, OptionsShell } from "./OptionsPages";

export default function PlannerPage({ tool, children }: { tool: "roll" | "size"; children: ReactNode }) {
  const { title, description } = calculatorPages[tool];
  return (
    <OptionsShell title={title} description={description} back={{ href: calculatorIndex, label: "All options calculators" }}>
      <p className="mb-6 text-sm text-blue-200">Manual inputs only. No live quotes, account, or order placement.</p>
      {children}
      <section className="mt-8 space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/35 p-5 sm:p-6">
        <h2 className="text-xl font-semibold text-white">What this model leaves out</h2>
        <p className="max-w-3xl leading-relaxed text-zinc-300">
          {tool === "roll" ? "The example assumes the old option can be closed and the replacement can be opened at the prices you enter. Actual fills, early assignment, collateral release, liquidity, dividends and taxes can change the outcome."
            : "This is a simple cash or share calculation, not broker buying power or a recommended position size. It does not account for other positions, pending orders, early assignment, liquidity, dividends or taxes."}
        </p>
        <p className="text-sm"><MethodologyLink />.</p>
      </section>
    </OptionsShell>
  );
}
