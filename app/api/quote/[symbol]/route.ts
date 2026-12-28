import { NextRequest, NextResponse } from "next/server";
import { marketDataCacheHeaders, noStoreHeaders } from "@/lib/api-cache";
import { isValidMarketSymbol, normalizeSymbol } from "@/lib/symbols";
import { fetchStockSnapshot } from "@/lib/stock-data";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ symbol: string }> }
) {
  try {
    let decodedSymbol: string;
    try {
      decodedSymbol = decodeURIComponent((await params).symbol);
    } catch {
      return NextResponse.json(
        { error: "Invalid symbol encoding" },
        { status: 404, headers: noStoreHeaders }
      );
    }
    
    const symbol = normalizeSymbol(decodedSymbol);
    if (!isValidMarketSymbol(symbol)) {
      return NextResponse.json(
        { error: "Invalid market symbol" },
        { status: 400, headers: noStoreHeaders }
      );
    }

    const snapshot = await fetchStockSnapshot(symbol);
    if (!snapshot) {
      return NextResponse.json(
        { error: "Failed to fetch quote data" },
        { status: 502, headers: noStoreHeaders }
      );
    }

    return NextResponse.json(snapshot, { headers: marketDataCacheHeaders });
  } catch (error) {
    console.error("Quote error:", error);
    return NextResponse.json(
      { error: "Failed to fetch quote data" },
      { status: 502, headers: noStoreHeaders }
    );
  }
}
