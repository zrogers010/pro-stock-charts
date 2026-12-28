import { CalculatorLinks, MethodologyLink, OptionsShell } from "@/components/options/OptionsPages";
import { calculatorIndex, calculatorPages, optionsHub, optionsMetadata } from "@/lib/options/pages";
import Link from "next/link";

const title = "Options Intelligence";
const description = "Understand the cash, shares, and downside behind an options trade. Start with a hypothetical example, then try your own prices and fees.";
const textLink = "text-blue-300 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";

export const metadata = optionsMetadata(optionsHub, title, description);

export default function OptionsPage() {
  return (
    <OptionsShell title={title} description={description} back={{ href: "/", label: "Back to charts" }}>
      <section aria-labelledby="options-example" className="mb-8 space-y-4 rounded-2xl border border-blue-900/75 bg-blue-950/25 p-5 sm:p-6">
        <h2 id="options-example" className="text-xl font-semibold text-white">Start with a cash-secured put</h2>
        <p className="max-w-3xl leading-relaxed text-zinc-300">
          One hypothetical $20 put at $0.40 per share pays $40 before fees and requires $2,000 in gross collateral.
          Try a $15 stock price at expiration to see how a $40 premium can still leave a $460 loss.
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
          <Link href={calculatorPages.put.path} className="rounded-lg bg-blue-400 px-4 py-2 font-semibold text-zinc-950 hover:bg-blue-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">
            Try the put calculator
          </Link>
          <Link href={calculatorPages.wheel.path} className={textLink}>Model what happens after assignment</Link>
        </div>
      </section>
      <section aria-labelledby="options-tools" className="space-y-4">
        <h2 id="options-tools" className="text-xl font-semibold text-white">Choose a tool</h2>
        <p className="text-sm text-zinc-300">Free manual-input tools. No quotes, signup, or order placement.</p>
        <CalculatorLinks cardHeading="h3" />
      </section>
      <nav aria-label="Options resources" className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-zinc-800 pt-5 text-sm">
        <Link href={calculatorIndex} className={textLink}>Browse all options calculators</Link>
        <MethodologyLink />
        <Link href="/data-disclaimer" className={textLink}>Data disclaimer</Link>
      </nav>
    </OptionsShell>
  );
}
