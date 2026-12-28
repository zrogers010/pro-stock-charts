import { OptionMetrics } from "@/components/options/ExpirationScenarios";
import ManualCalculator from "@/components/options/ManualCalculator";
import { MethodologyLink, OptionsShell } from "@/components/options/OptionsPages";
import { demoCalculatorPreset } from "@/lib/options/demo-payoff";
import { demoContractReturnPath, demoRobots } from "@/lib/options/demo-routes";
import { parseUsd } from "@/lib/options/money";
import { formatUsd } from "@/lib/options/presentation";
import { getDemoOptionsChain, isOptionsChainDemoEnabled } from "@/lib/providers/options-demo-provider";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

const description = "Edit a hypothetical expiration scenario initialized from a fictional contract and its synthetic snapshot.";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Synthetic Contract Calculator",
  description,
  robots: demoRobots,
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
};

function UtcTime({ iso }: { iso: string }) {
  return <time dateTime={iso}>{iso.slice(0, 10)} {iso.slice(11, 19)} UTC</time>;
}

export default async function DemoCalculatorPage({ params }: { params: Promise<{ snapshotId: string; contractId: string }> }) {
  if (!isOptionsChainDemoEnabled()) notFound();
  const snapshot = getDemoOptionsChain();
  if (!snapshot) notFound();
  const { snapshotId, contractId } = await params;
  const preset = demoCalculatorPreset(snapshot, snapshotId, contractId);
  if (!preset) notFound();
  const { contract, input } = preset;

  return (
    <OptionsShell title={contract.right === "put" ? "Cash-Secured Put Demo Calculator" : "Covered Call Demo Calculator"}
      description={description}
      back={{ href: demoContractReturnPath(snapshot.snapshotId, contract.id), label: "Back to this contract in the demo chain" }}>
      <section aria-labelledby="demo-calculator-context" className="mb-6 space-y-4 rounded-2xl border border-amber-900/70 bg-amber-950/30 p-4 sm:p-6">
        <h2 id="demo-calculator-context" className="text-xl font-semibold text-amber-200">Demo only — not market data.</h2>
        <p className="text-sm leading-relaxed text-zinc-300">
          The snapshot values below are fictional and stay fixed when you edit the scenario. The calculator starts with
          the synthetic bid, one standard contract and zero fees.
          {contract.right === "call" && " The example assumes 100 fictional eligible shares."}
          {" "}No prices here are executable, and no trades can be placed.
        </p>
        <OptionMetrics metrics={[
          ["Fictional contract", `${snapshot.underlying.symbol} · ${contract.id}`],
          ["Original strike and expiration", <>{formatUsd(parseUsd(contract.strike)!)} · <time dateTime={contract.expiry}>{contract.expiry}</time></>],
          ["Synthetic snapshot ID", snapshot.snapshotId],
          ["Synthetic snapshot time", <UtcTime iso={snapshot.asOf} />],
          ["Original illustrative bid", formatUsd(parseUsd(input.premiumPerShare)!)],
          ["Option observed at (simulated)", contract.quote.observedAt ? <UtcTime iso={contract.quote.observedAt} /> : "Unavailable"],
        ]} />
      </section>
      <ManualCalculator key={`${snapshot.snapshotId}:${contract.id}`} strategy={contract.right} demoPreset={input} />
      <p className="mt-6 text-sm text-zinc-300">
        Results are hypothetical at expiration and do not account for early assignment, dividends, taxes or liquidity.{" "}
        <MethodologyLink /> for the assumptions and limitations.
      </p>
    </OptionsShell>
  );
}
