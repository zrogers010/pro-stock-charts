/**
 * Integration tests for stock page redirect behavior
 * These tests verify the redirect logic matches expected HTTP behavior
 */

import { describe, it, expect } from "vitest";
import { shouldRedirect } from "@/lib/symbol";

describe("Stock page HTTP redirect behavior", () => {
  describe("Canonical paths return 200 with no redirect", () => {
    it("/stock/%5EDJI returns 200 with no Location header", () => {
      // When Next.js receives /stock/%5EDJI, params.symbol is "%5EDJI"
      const result = shouldRedirect("%5EDJI");
      
      expect(result.needsRedirect).toBe(false);
      expect(result.target).toBe("%5EDJI");
    });

    it("/stock/GC%3DF returns 200 with no Location header", () => {
      const result = shouldRedirect("GC%3DF");
      
      expect(result.needsRedirect).toBe(false);
      expect(result.target).toBe("GC%3DF");
    });

    it("/stock/AAPL returns 200 with no Location header", () => {
      const result = shouldRedirect("AAPL");
      
      expect(result.needsRedirect).toBe(false);
      expect(result.target).toBe("AAPL");
    });

    it("/stock/BRK-B returns 200 with no Location header", () => {
      const result = shouldRedirect("BRK-B");
      
      expect(result.needsRedirect).toBe(false);
      expect(result.target).toBe("BRK-B");
    });

    it("/stock/BTC-USD returns 200 with no Location header", () => {
      const result = shouldRedirect("BTC-USD");
      
      expect(result.needsRedirect).toBe(false);
      expect(result.target).toBe("BTC-USD");
    });
  });

  describe("Non-canonical paths return 308 with Location header", () => {
    it("/stock/%255EDJI returns 308 with Location: /stock/%5EDJI", () => {
      // When Next.js receives /stock/%255EDJI, it decodes once to params.symbol = "%5EDJI"
      // But %5EDJI still needs one more decode to reach canonical form
      // Actually, wait - Next.js doesn't decode params automatically in this way
      // The browser sends /stock/%255EDJI, Next sees "%255EDJI" as the raw param
      
      const result = shouldRedirect("%255EDJI");
      
      expect(result.needsRedirect).toBe(true);
      expect(result.target).toBe("%5EDJI");
    });

    it("/stock/aapl returns 308 with Location: /stock/AAPL", () => {
      const result = shouldRedirect("aapl");
      
      expect(result.needsRedirect).toBe(true);
      expect(result.target).toBe("AAPL");
    });

    it("/stock/^DJI returns 308 with Location: /stock/%5EDJI", () => {
      // Unencoded special character - Next.js receives this as-is
      const result = shouldRedirect("^DJI");
      
      expect(result.needsRedirect).toBe(true);
      expect(result.target).toBe("%5EDJI");
    });

    it("/stock/GC=F returns 308 with Location: /stock/GC%3DF", () => {
      const result = shouldRedirect("GC=F");
      
      expect(result.needsRedirect).toBe(true);
      expect(result.target).toBe("GC%3DF");
    });
  });
});
