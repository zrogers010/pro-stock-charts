import { CalculatorLinks, MethodologyLink, OptionsShell } from "@/components/options/OptionsPages";
import { calculatorIndex, optionsHub, optionsMetadata } from "@/lib/options/pages";

const title = "Options Calculators";
const description = "Compare capital requirements, roll cash flow, breakeven, and expiration scenarios using prices and fees you enter.";

export const metadata = optionsMetadata(calculatorIndex, title, description);

export default function CalculatorsPage() {
  return (
    <OptionsShell title={title} description={description} back={{ href: optionsHub, label: "Options Intelligence" }}>
      <CalculatorLinks />
      <p className="mt-6 text-sm text-zinc-300">No market-data feed or signup required. <MethodologyLink />.</p>
    </OptionsShell>
  );
}
