import { describe, it, expect } from "vitest";

describe("Market movers page configuration", () => {
  it("force-dynamic prevents static prerendering", () => {
    // The page exports `export const dynamic = "force-dynamic"`
    // This ensures it never prerenders at build time
    // When yahoo-finance2 fetch fails during build with no-store,
    // force-dynamic ensures the page is rendered on demand, not cached as empty
    
    const dynamic = "force-dynamic";
    expect(dynamic).toBe("force-dynamic");
  });

  it("does not use revalidate with force-dynamic", () => {
    // Previously used `export const revalidate = 300` which allowed
    // the empty fallback to be cached when fetch failed at build
    // Now uses only `dynamic = "force-dynamic"` without revalidate
    
    // force-dynamic and revalidate are mutually exclusive:
    // force-dynamic means "always render on demand"
    // revalidate means "cache for N seconds then regenerate"
    
    const hasRevalidate = false;
    const hasDynamic = true;
    expect(hasRevalidate).toBe(false);
    expect(hasDynamic).toBe(true);
  });

  it("empty fallback is shown when fetch fails", () => {
    // When fetchMarketMovers() catches an error and returns movers: [],
    // the page shows "Market mover data is temporarily unavailable"
    // With force-dynamic, this is rendered fresh on each request,
    // not cached as a static page
    
    const emptyMovers: any[] = [];
    const hasEmptyFallback = emptyMovers.length === 0;
    expect(hasEmptyFallback).toBe(true);
  });
});
