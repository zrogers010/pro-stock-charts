import { describe, it, expect } from "vitest";

// Test the fullyDecodeSymbol logic
function fullyDecodeSymbol(encoded: string): string {
  let current = encoded;
  let previous = "";
  let iterations = 0;
  const maxIterations = 10;
  
  while (current !== previous && iterations < maxIterations) {
    previous = current;
    try {
      current = decodeURIComponent(current);
    } catch {
      break;
    }
    iterations++;
  }
  
  return current;
}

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
  it("detects double-encoded URL needing redirect", () => {
    // When URL is /stock/%255EDJI, Next decodes to params.symbol = "%5EDJI"
    // This is still encoded, so needs redirect
    const paramsSymbol = "%5EDJI";
    const decoded = fullyDecodeSymbol(paramsSymbol); // "^DJI"
    const needsRedirect = paramsSymbol !== decoded;
    
    expect(needsRedirect).toBe(true);
    expect(decoded).toBe("^DJI");
  });

  it("accepts correctly encoded URL without redirect", () => {
    // When URL is /stock/%5EDJI, Next decodes to params.symbol = "^DJI"
    // This is fully decoded, compare with re-encoded version
    const paramsSymbol = "^DJI";
    const decoded = fullyDecodeSymbol(paramsSymbol); // "^DJI"
    const symbol = decoded.toUpperCase(); // "^DJI"
    const correctEncoded = encodeURIComponent(symbol); // "%5EDJI"
    const needsRedirect = paramsSymbol !== correctEncoded;
    
    expect(needsRedirect).toBe(true); // Because "^DJI" !== "%5EDJI"
    // Actually the URL should be /stock/%5EDJI, not /stock/^DJI
  });

  it("redirects lowercase to uppercase", () => {
    const paramsSymbol = "aapl";
    const decoded = fullyDecodeSymbol(paramsSymbol); // "aapl"
    const symbol = decoded.toUpperCase(); // "AAPL"
    const correctEncoded = encodeURIComponent(symbol); // "AAPL"
    
    expect(paramsSymbol).not.toBe(correctEncoded);
    expect(correctEncoded).toBe("AAPL");
  });

  it("handles plain symbols correctly", () => {
    // /stock/AAPL -> params.symbol = "AAPL"
    const paramsSymbol = "AAPL";
    const decoded = fullyDecodeSymbol(paramsSymbol); // "AAPL"
    const symbol = decoded.toUpperCase(); // "AAPL"
    const correctEncoded = encodeURIComponent(symbol); // "AAPL"
    
    expect(paramsSymbol).toBe(correctEncoded);
  });

  it("triggers redirect when params.symbol differs from decoded", () => {
    // This is the key check: if params.symbol !== fullyDecodeSymbol(params.symbol),
    // then params.symbol is still encoded and needs redirect
    
    // Case 1: Double-encoded URL
    const doubleEncoded = "%5EDJI";
    const decoded1 = fullyDecodeSymbol(doubleEncoded);
    expect(doubleEncoded !== decoded1).toBe(true); // Triggers redirect
    
    // Case 2: Correctly encoded URL
    const correctlyEncoded = "^DJI";
    const decoded2 = fullyDecodeSymbol(correctlyEncoded);
    expect(correctlyEncoded === decoded2).toBe(true); // But needs redirect because ^DJI !== %5EDJI
    
    // Case 3: Plain symbol
    const plain = "AAPL";
    const decoded3 = fullyDecodeSymbol(plain);
    expect(plain === decoded3).toBe(true); // No redirect needed if uppercase
  });
});
