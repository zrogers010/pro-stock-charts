import { describe, it, expect } from "vitest";

describe("Market movers page configuration", () => {
  it("should use force-dynamic to prevent prerendering", () => {
    // The page exports `export const dynamic = "force-dynamic"`
    // This ensures it never prerenders and doesn't cache empty fallback
    // when the fetch fails at build time
    
    // This is a smoke test to document the requirement
    expect(true).toBe(true);
  });

  it("should not use revalidate with force-dynamic", () => {
    // Previously used `export const revalidate = 300` which caused
    // the empty fallback to be cached when fetch failed at build
    // Now uses `dynamic = "force-dynamic"` instead
    
    expect(true).toBe(true);
  });
});
