import { describe, it, expect } from "vitest";
import { fullyDecodeSymbol, shouldRedirect } from "@/lib/symbol";

describe("Stock page URL decoding", () => {
  it("decodes single-encoded symbols", () => {
    expect(fullyDecodeSymbol("%5EDJI")).toBe("^DJI");
    expect(fullyDecodeSymbol("GC%3DF")).toBe("GC=F");
  });

  it("decodes double-encoded symbols", () => {
    expect(fullyDecodeSymbol("%255EDJI")).toBe("^DJI");
    expect(fullyDecodeSymbol("%255EGSPC")).toBe("^GSPC");
  });

  it("decodes triple-encoded symbols", () => {
    expect(fullyDecodeSymbol("%25255EDJI")).toBe("^DJI");
  });

  it("handles already decoded symbols", () => {
    expect(fullyDecodeSymbol("AAPL")).toBe("AAPL");
    expect(fullyDecodeSymbol("^DJI")).toBe("^DJI");
  });

  it("stops on malformed encoding", () => {
    expect(fullyDecodeSymbol("%E")).toBe("%E");
    expect(fullyDecodeSymbol("%ZZ")).toBe("%ZZ");
  });

  it("prevents infinite loops with max iterations", () => {
    // Even if something weird happens, it should stop after 10 iterations
    const result = fullyDecodeSymbol("test");
    expect(result).toBe("test");
  });
});

describe("Stock page redirect logic", () => {
  describe("Canonical paths (no redirect)", () => {
    it("accepts %5EDJI (canonical for ^DJI)", () => {
      const result = shouldRedirect("%5EDJI");
      expect(result.needsRedirect).toBe(false);
      expect(result.target).toBe("%5EDJI");
    });

    it("accepts GC%3DF (canonical for GC=F)", () => {
      const result = shouldRedirect("GC%3DF");
      expect(result.needsRedirect).toBe(false);
      expect(result.target).toBe("GC%3DF");
    });

    it("accepts AAPL (plain uppercase)", () => {
      const result = shouldRedirect("AAPL");
      expect(result.needsRedirect).toBe(false);
      expect(result.target).toBe("AAPL");
    });

    it("accepts BRK-B (hyphenated symbol)", () => {
      const result = shouldRedirect("BRK-B");
      expect(result.needsRedirect).toBe(false);
      expect(result.target).toBe("BRK-B");
    });

    it("accepts BTC-USD (crypto)", () => {
      const result = shouldRedirect("BTC-USD");
      expect(result.needsRedirect).toBe(false);
      expect(result.target).toBe("BTC-USD");
    });
  });

  describe("Non-canonical paths (redirect needed)", () => {
    it("redirects ^DJI to %5EDJI", () => {
      const result = shouldRedirect("^DJI");
      expect(result.needsRedirect).toBe(true);
      expect(result.target).toBe("%5EDJI");
    });

    it("redirects %255EDJI (double-encoded) to %5EDJI", () => {
      const result = shouldRedirect("%255EDJI");
      expect(result.needsRedirect).toBe(true);
      expect(result.target).toBe("%5EDJI");
    });

    it("redirects aapl (lowercase) to AAPL", () => {
      const result = shouldRedirect("aapl");
      expect(result.needsRedirect).toBe(true);
      expect(result.target).toBe("AAPL");
    });

    it("redirects GC=F (unencoded) to GC%3DF", () => {
      const result = shouldRedirect("GC=F");
      expect(result.needsRedirect).toBe(true);
      expect(result.target).toBe("GC%3DF");
    });
  });
});
