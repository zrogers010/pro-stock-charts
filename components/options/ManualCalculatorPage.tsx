import { calculatorIndex, calculatorPages, optionsHub } from "@/lib/options/pages";
import type { Strategy } from "@/lib/options/manual-scenario";
import Link from "next/link";
import ManualCalculator from "./ManualCalculator";
import { MethodologyLink, OptionsShell } from "./OptionsPages";

export default function ManualCalculatorPage({ strategy }: { strategy: Strategy }) {
  const { title, description } = calculatorPages[strategy];
  return (
    <OptionsShell title={title} description={description} back={{ href: calculatorIndex, label: "All options calculators" }}>
      <p className="mb-5 text-sm text-zinc-300">Manual inputs only. No live quotes, account, or order placement.</p>
      <ManualCalculator strategy={strategy} />
      <section className="mt-8 space-y-3 border-t border-zinc-800 pt-6">
        <h2 className="text-lg font-semibold text-white">What this model leaves out</h2>
        <p className="max-w-3xl text-sm leading-relaxed text-zinc-300">
          Results are hypothetical and apply only at expiration. They don’t account for early assignment,
          dividends, taxes, liquidity, or the price you might actually receive. {strategy === "put"
            ? "Providing collateral does not protect against a loss if the stock falls. Broker buying power can differ from gross collateral."
            : "Owning the shares covers the call obligation but does not remove stock downside. The short call limits upside."}
        </p>
        <p className="text-sm"><MethodologyLink /> · <Link href={optionsHub} className="text-blue-300 underline underline-offset-4">Options Intelligence</Link></p>
      </section>
    </OptionsShell>
  );
}
