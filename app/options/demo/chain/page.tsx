import DemoChainPreview from "@/components/options/DemoChainPreview";
import { MethodologyLink, OptionsShell } from "@/components/options/OptionsPages";
import { resolveDemoContract } from "@/lib/options/demo-payoff";
import { demoChainPath, demoRobots } from "@/lib/options/demo-routes";
import { parseUsd } from "@/lib/options/money";
import { optionsHub, optionsMetadata } from "@/lib/options/pages";
import { getDemoOptionsChain, isOptionsChainDemoEnabled } from "@/lib/providers/options-demo-provider";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

const title = "Synthetic Options Chain Demo";
const description = "Inspect fictional options contracts, quote quality and expiration payoff for a synthetic underlying.";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  ...optionsMetadata(demoChainPath, title, description),
  robots: demoRobots,
};

export default async function DemoChainPage({ searchParams }: {
  searchParams: Promise<{ snapshot?: string | string[]; contract?: string | string[]; comparison?: string | string[]; price?: string | string[] }>;
}) {
  if (!isOptionsChainDemoEnabled()) notFound();
  const { snapshot: snapshotId, contract: contractId, comparison, price } = await searchParams;
  const snapshot = getDemoOptionsChain();
  const contract = snapshot && resolveDemoContract(snapshot, snapshotId, contractId);
  const comparisonRight = comparison === "call" ? "call" : "put";
  const comparisonPrice = (comparison === "call" || comparison === "put") && typeof price === "string" && parseUsd(price) !== null ? price : undefined;

  return (
    <OptionsShell title={title} description={description} back={{ href: optionsHub, label: "Options Intelligence" }}>
      <p className="mb-6 rounded-xl border border-amber-900/70 bg-amber-950/30 p-4 text-sm leading-relaxed text-amber-200">
        <strong>Demo only — not market data.</strong> The symbol, prices, timestamps and contract terms are fictional.
        There are no live or delayed quotes and no trades can be placed here.
      </p>
      {snapshot ? <DemoChainPreview key={contract?.id ?? snapshot.snapshotId} snapshot={snapshot} initialContractId={contract?.id}
        comparisonRight={comparisonRight} comparisonPrice={comparisonPrice} /> : (
        <p role="status" className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-sm text-zinc-300">
          The synthetic fixture is unavailable. No substitute quotes are shown.
        </p>
      )}
      <p className="mt-6 text-sm text-zinc-300"><MethodologyLink /> for expiration payoff assumptions.</p>
    </OptionsShell>
  );
}
