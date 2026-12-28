export const demoChainPath = "/options/demo/chain";
export const demoScreenerPath = "/options/demo/screener";
export const demoRobots = { index: false, follow: false, googleBot: { index: false, follow: false } };

export function demoCalculatorPath(snapshotId: string, contractId: string) {
  return `${demoChainPath}/${encodeURIComponent(snapshotId)}/${encodeURIComponent(contractId)}`;
}

export function demoContractReturnPath(snapshotId: string, contractId: string) {
  const query = new URLSearchParams({ snapshot: snapshotId, contract: contractId });
  return `${demoChainPath}?${query}#demo-contract-detail`;
}
