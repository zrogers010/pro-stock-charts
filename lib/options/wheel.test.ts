import { describe, expect, it } from "vitest";
import { parseUsd } from "./money";
import { simulateWheel, wheelExample } from "./wheel";

const usd = (dollars: string) => parseUsd(dollars)!;

describe("manual single-cycle wheel", () => {
  it("reconciles one assigned put followed by a called-away stock position, net of fees", () => {
    expect(simulateWheel(wheelExample)).toMatchObject({ ok: true, showCall: true, value: {
      state: "shares-sold", collateral: usd("2000"), putCredit: usd("39"), purchaseDebit: usd("2005"),
      callCredit: usd("59"), saleProceeds: usd("2195"), endingShares: BigInt(0),
      cashFlow: usd("288"), shareValue: usd("0"), profitLoss: usd("288"), realized: usd("288"), stockUnrealized: usd("0"),
      putDays: BigInt(14), waitDays: BigInt(7), callDays: BigInt(14),
    } });
  });

  it.each(["20", "25"])("stops after the put at stock price %s and ignores unused call inputs and fees", (putExpiryPrice) => {
    const result = simulateWheel({ ...wheelExample, putExpiryPrice, callStrike: "", callPremium: "-4" });
    expect(result).toMatchObject({ ok: true, showCall: false, value: {
      state: "put-expired", purchaseDebit: null, callCredit: null, saleProceeds: null, endingShares: BigInt(0), profitLoss: usd("39"),
    } });
  });

  it("does not sell shares at the call strike; cash flow and ending mark stay separate", () => {
    expect(simulateWheel({ ...wheelExample, callStockPrice: "22" })).toMatchObject({ ok: true, value: {
      state: "shares-held", saleProceeds: null, endingShares: BigInt(100), cashFlow: -usd("1907"),
      shareValue: usd("2200"), profitLoss: usd("293"), realized: usd("98"), stockUnrealized: usd("195"),
    } });
  });

  it("lets a stock-price collapse outweigh both premiums, including fractional input prices", () => {
    expect(simulateWheel({ ...wheelExample, callStockPrice: "0", callPremium: "0.6001" })).toMatchObject({
      ok: true, value: { shareValue: usd("0"), profitLoss: -usd("1906.99") },
    });
  });

  it("validates the active stage and never substitutes example values for invalid inputs", () => {
    expect(simulateWheel({ ...wheelExample, putStrike: "0", putExpiryPrice: "Infinity" })).toMatchObject({
      ok: false, showCall: false, errors: { putStrike: expect.any(String), putExpiryPrice: expect.any(String) },
    });
    expect(simulateWheel({ ...wheelExample, callStrike: "", callStockPrice: "0.00001" })).toMatchObject({
      ok: false, showCall: true, errors: { callStrike: expect.any(String), callStockPrice: expect.any(String) },
    });
  });

  it("can close the unassigned put for a loss before expiration", () => {
    expect(simulateWheel({ ...wheelExample, putExit: "close", putClosePremium: "0.50", putExpiryPrice: "invalid" })).toMatchObject({
      ok: true, showCall: false, value: { state: "put-closed", putCloseDebit: usd("51"), profitLoss: -usd("12") },
    });
  });

  it("can wait without selling a call or buy a call back without selling stock", () => {
    expect(simulateWheel({ ...wheelExample, callExit: "skip", waitDays: "730", callStockPrice: "10", callStrike: "" })).toMatchObject({
      ok: true, value: { state: "no-call", profitLoss: -usd("966"), callCredit: null, waitDays: BigInt(730), callDays: BigInt(0) },
    });
    expect(simulateWheel({ ...wheelExample, callExit: "close", callStockPrice: "21" })).toMatchObject({
      ok: true, value: { state: "call-closed", callCloseDebit: usd("31"), profitLoss: usd("162"), realized: usd("67"),
        stockUnrealized: usd("95"), callUnrealized: null, saleProceeds: null },
    });
  });

  it("subtracts the marked open liability and reconciles realized and unrealized P/L", () => {
    const result = simulateWheel({ ...wheelExample, callExit: "open", callStockPrice: "21", callClosingPrice: "0.75" });
    expect(result).toMatchObject({ ok: true, value: { state: "call-open", callLiability: usd("75"), realized: usd("39"),
      stockUnrealized: usd("95"), callUnrealized: -usd("16"), profitLoss: usd("118") } });
    if (!result.ok) throw new Error("Open-call scenario should be valid");
    const { profitLoss, realized, stockUnrealized, callUnrealized } = result.value;
    expect(profitLoss).toBe(realized + stockUnrealized + callUnrealized!);
    expect(simulateWheel({ ...wheelExample, callExit: "open", callClosingPrice: "", waitDays: "3651" })).toMatchObject({
      ok: false, showCall: true, errors: { callClosingPrice: expect.any(String), waitDays: expect.any(String) },
    });
  });
});
