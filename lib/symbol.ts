/**
 * Symbol encoding and normalization utilities
 */

/**
 * Fully decode a URL-encoded symbol by repeatedly applying decodeURIComponent
 * until the value is stable. Handles single, double, and triple encoding.
 * Stops on malformed encoding or after max iterations.
 */
export function fullyDecodeSymbol(encoded: string): string {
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

/**
 * Check if a params.symbol value needs to redirect to its canonical encoded form.
 * Returns the redirect target and whether a redirect is needed.
 */
export function shouldRedirect(paramsSymbol: string): { 
  needsRedirect: boolean; 
  target: string;
} {
  const decodedSymbol = fullyDecodeSymbol(paramsSymbol);
  const symbol = decodedSymbol.toUpperCase();
  const correctEncoded = encodeURIComponent(symbol);
  
  return {
    needsRedirect: paramsSymbol !== correctEncoded,
    target: correctEncoded,
  };
}
