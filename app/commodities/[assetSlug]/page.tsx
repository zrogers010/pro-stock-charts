import CuratedAssetPage from "@/components/CuratedAssetPage";
import {
  assetToSlug,
  curatedAssetJsonLd,
  getCuratedAsset,
  getCuratedAssetMetadata,
} from "@/lib/market-pages";
import { getMarketHub } from "@/lib/markets";
import { notFound } from "next/navigation";

const hubSlug = "commodities";

export async function generateStaticParams() {
  return getMarketHub(hubSlug)!.assets.map((asset) => ({
    assetSlug: assetToSlug(asset),
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ assetSlug: string }> }) {
  const { assetSlug } = await params;
  return getCuratedAssetMetadata(hubSlug, assetSlug);
}

export default async function CommodityCuratedPage({
  params,
}: {
  params: Promise<{ assetSlug: string }>;
}) {
  const { assetSlug } = await params;
  const match = getCuratedAsset(hubSlug, assetSlug);
  if (!match) notFound();
  const jsonLd = curatedAssetJsonLd(hubSlug, assetSlug);

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <CuratedAssetPage asset={match.asset} hub={match.hub} />
    </>
  );
}
