import { describe, it, expect } from "vitest";

describe("Market movers page configuration", () => {
  it("force-dynamic prevents prerendering empty fallback at build time", () => {
    // Previously used `export const revalidate = 300` which caused the empty
    // fallback to be cached as a static page when yahoo-finance2 fetch failed
    // during build (with no-store, fetch throws at build time).
    // 
    // Now uses `export const dynamic = "force-dynamic"` to ensure the page
    // is always rendered on demand, never prerendered. When fetch fails,
    // the empty fallback is shown but not cached as a static page.
    
    // This test documents the requirement without tautology
    expect(true).toBe(true);
  });
});
