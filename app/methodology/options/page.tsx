import { OptionsShell } from "@/components/options/OptionsPages";
import { calculatorPages, methodologyPath, optionsHub, optionsMetadata } from "@/lib/options/pages";
import Link from "next/link";

const title = "Options Calculator Methodology";
const description = "How ProStockCharts calculates premium, collateral, breakeven, and expiration profit or loss for cash-secured puts and covered calls.";

export const metadata = optionsMetadata(methodologyPath, title, description);
const link = "text-blue-300 underline underline-offset-4";
const heading = "text-xl font-semibold text-white";

export default function MethodologyPage() {
  return (
    <OptionsShell title={title} description={description} back={{ href: optionsHub, label: "Options Intelligence" }}>
      <article className="max-w-3xl space-y-8 leading-relaxed text-zinc-300">
        <section className="space-y-3">
          <h2 className={heading}>Inputs and fees</h2>
          <p>
            The model covers hypothetical short puts and fully covered short calls on standard physically settled US
            equity or ETF contracts with 100 shares per contract. It does not cover adjusted or cash-settled contracts.
            Prices are in USD. Gross premium is premium per share times the number of shares in all contracts.
            Entry fees are deducted once in every scenario. Assignment fees apply only where assignment is modeled.
            Both fees are total dollar amounts for the position.
          </p>
          <p>
            Inputs accept up to four decimal places. Calculations use exact fixed-point amounts; breakevens and ratios
            retain their exact fractions until display. An approximation sign marks a rounded result. Days to expiration
            are entered manually for context and don’t affect P/L. The inputs aren’t quotes or estimated fills.
          </p>
        </section>
        <section className="space-y-3">
          <h2 className={heading}>Cash-secured put</h2>
          <p>
            Gross collateral is strike times shares, without subtracting premium. The gross premium-to-collateral
            ratio is premium divided by that collateral. Below the strike the model assumes the shares are bought at
            the strike. At expiration, subtract the value of the put obligation (strike minus stock price, floored
            at zero) times shares and the relevant fees from the gross premium.
          </p>
          <p>
            Example: one $20 put with $0.40 premium per share and no fees requires $2,000 gross collateral and
            receives $40 gross premium, or 2% of collateral. Breakeven is $19.60. A $15 stock price at expiration
            gives a $460 loss; a stock price of zero gives a $1,960 loss.
          </p>
          <Link className={link} href={calculatorPages.put.path}>Use the cash-secured put calculator</Link>
        </section>
        <section className="space-y-3">
          <h2 className={heading}>Covered call</h2>
          <p>
            The modeled position must have enough eligible, uncommitted shares to cover every contract. Stock-only
            P/L is the change from the selected acquisition cost or manual market reference, times covered shares.
            For combined P/L, add the gross premium and subtract the call obligation (stock price minus strike,
            floored at zero) times shares and the relevant fees. Above the strike the model assumes the shares are
            sold at the strike. An acquisition cost and a current market reference answer different questions;
            neither is automatically a tax basis.
          </p>
          <p>
            Example: with 100 shares referenced at $50, one $55 call at $1.20 per share receives $120 gross
            premium, or 2.4% of the $5,000 stock reference exposure. With no fees, breakeven is $48.80 and the
            combined position is capped at $620 profit. A $40 stock price at expiration gives an $880 loss.
          </p>
          <Link className={link} href={calculatorPages.call.path}>Use the covered call calculator</Link>
        </section>
        <section className="space-y-3">
          <h2 className={heading}>Breakeven, assignment, and limitations</h2>
          <p>
            A breakeven is a nonnegative stock price where modeled expiration P/L is exactly zero. The model
            assumes no assignment at the strike. An assignment fee can make P/L jump there, so there may be no
            exact breakeven or more than one price with zero P/L. The put’s breakeven buffer compares a unique
            breakeven price with the starting stock price. It isn’t a probability of loss or assignment.
          </p>
          <p>
            Premium ratios are gross and not annualized. They are not forecasts. The model excludes early
            assignment, dividends, stock transaction costs, taxes, and slippage, and cannot determine margin or
            actual assignment. See the <Link className={link} href="/data-disclaimer">data disclaimer</Link> and the{" "}
            <a className={link} href="https://www.theocc.com/company-information/documents-and-archives/options-disclosure-document">
              OCC options disclosure
            </a>{" "}for more on risks. These tools are for education and research, not investment advice.
          </p>
        </section>
      </article>
    </OptionsShell>
  );
}
