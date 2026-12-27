import DemoChainPreview from "@/components/options/DemoChainPreview";
import { MethodologyLink, OptionsShell } from "@/components/options/OptionsPages";
import { optionsHub, optionsMetadata } from "@/lib/options/pages";
import { getDemoOptionsChain } from "@/lib/providers/options-demo-provider";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

const title = "Synthetic Options Chain Demo";
const description = "Inspect fictional options contracts, quote quality and expiration payoff for a synthetic underlying.";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  ...optionsMetadata("/options/demo/chain", title, description),
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function DemoChainPage() {
  if (process.env.OPTIONS_CHAIN_DEMO !== "1") notFound();
  const snapshot = getDemoOptionsChain();

  return (
    <OptionsShell title={title} description={description} back={{ href: optionsHub, label: "Options Intelligence" }}>
      <p className="mb-6 rounded-xl border border-amber-900/70 bg-amber-950/30 p-4 text-sm leading-relaxed text-amber-200">
        <strong>Demo only — not market data.</strong> The symbol, prices, timestamps and contract terms are fictional.
        There are no live or delayed quotes and no trades can be placed here.
      </p>
      {snapshot ? <DemoChainPreview snapshot={snapshot} /> : (
        <p role="status" className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-sm text-zinc-300">
          The synthetic fixture is unavailable. No substitute quotes are shown.
        </p>
      )}
      <p className="mt-6 text-sm text-zinc-300"><MethodologyLink /> for expiration payoff assumptions.</p>
    </OptionsShell>
  );
}
