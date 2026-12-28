import { MethodologyLink, OptionsShell } from "@/components/options/OptionsPages";
import WheelSimulator from "@/components/options/WheelSimulator";
import { calculatorIndex, calculatorPages, optionsMetadata } from "@/lib/options/pages";

const { path, title, description } = calculatorPages.wheel;

export const metadata = optionsMetadata(path, title, description);

export default function WheelPage() {
  return (
    <OptionsShell title={title} description={description} back={{ href: calculatorIndex, label: "All options calculators" }}>
      <p className="mb-6 text-sm text-blue-200">Manual inputs only. No live quotes, account, or order placement.</p>
      <WheelSimulator />
      <section className="mt-8 space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/35 p-5 sm:p-6">
        <h2 className="text-xl font-semibold text-white">What this model leaves out</h2>
        <p className="max-w-3xl leading-relaxed text-zinc-300">
          This is one hypothetical cycle, not a backtest. The simulator does not model rolling, early assignment, dividends,
          taxes, or the ability to get your chosen premium. Falling stock prices can outweigh all premium collected.
          Scenario inputs stay on this page and are not saved.
        </p>
        <p className="text-sm"><MethodologyLink />.</p>
      </section>
    </OptionsShell>
  );
}
