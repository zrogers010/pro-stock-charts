import { CalculatorLinks, MethodologyLink, OptionsShell } from "@/components/options/OptionsPages";
import { calculatorIndex, optionsHub, optionsMetadata } from "@/lib/options/pages";
import Link from "next/link";

const title = "Options Intelligence";
const description = "Explore the capital, obligations, and downside of cash-secured puts and covered calls with free manual calculators.";

export const metadata = optionsMetadata(optionsHub, title, description);

export default function OptionsPage() {
  return (
    <OptionsShell title={title} description={description} back={{ href: "/", label: "Back to charts" }}>
      <CalculatorLinks />
      <section className="mt-8 space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/35 p-5 sm:p-6">
        <h2 className="text-xl font-semibold text-white">Start with a scenario</h2>
        <p className="max-w-3xl leading-relaxed text-zinc-300">
          The examples are hypothetical. Change the premium, strike, fees, and stock price to see how the position
          behaves at expiration. Compare the premium with the capital at risk, and check what happens if the stock falls.
          No quotes are fetched for these calculations.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link href={calculatorIndex} className="text-blue-300 underline underline-offset-4">Browse all options calculators</Link>
          <MethodologyLink />
          <Link href="/data-disclaimer" className="text-blue-300 underline underline-offset-4">Data disclaimer</Link>
        </div>
      </section>
    </OptionsShell>
  );
}
