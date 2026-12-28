import { OptionsShell } from "@/components/options/OptionsPages";
import { calculatorPages, methodologyPath, optionsHub, optionsMetadata } from "@/lib/options/pages";
import Link from "next/link";

const title = "Options Calculator Methodology";
const description = "How ProStockCharts models options premium, collateral, breakeven, expiration payoff, roll cash flow, and a wheel episode.";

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
          <h2 className={heading}>Rolling a short option</h2>
          <p>
            A roll buys to close a still-open option and sells to open a different one. Both legs must use the same
            underlying, strategy and number of standard contracts. An expired or assigned option cannot be closed
            in this model. A covered-call replacement requires enough eligible shares once the old call is closed.
          </p>
          <p>
            Net roll cash flow is the new opening credit minus the buy-to-close debit, the close fee and the new
            opening fee. The old option’s realized P/L instead subtracts the buy-to-close debit and the old
            opening and closing fees from the original premium. The new credit is not realized profit.
            For example, with $100 originally received, a $250 debit to close and a $300 new credit, with no fees,
            net cash flow is +$50, the old option realizes a $150 loss and the replacement remains open.
          </p>
          <p>
            The replacement payoff uses only the new strike, premium, fees and (for covered calls) the manual stock
            reference. For a put, the modeled stock cost if assigned is the replacement strike less net opening
            credit per share, plus any modeled assignment fee per share. For a covered call, the displayed stock
            reference after premium subtracts only net replacement opening credit per share; it isn’t a tax basis.
            The difference in calendar days uses the same starting date for both legs and does not measure the
            chance of assignment.
          </p>
          <Link className={link} href={calculatorPages.roll.path}>Use the options roll calculator</Link>
        </section>
        <section className="space-y-3">
          <h2 className={heading}>Collateral position sizing</h2>
          <p>
            For puts, gross collateral is strike times deliverable shares. Maximum whole contracts are available
            cash divided by gross collateral plus opening fee per contract, rounded down. Premium does not
            increase that capacity. For example, $4,500 of available cash, a $20 strike, and a $1 opening fee per
            contract can support two contracts, with $498 left after $4,000 collateral and $2 of opening fees.
          </p>
          <p>
            For calls, divide eligible shares by 100 and round down. The manual stock reference values the shares,
            not additional cash collateral. Fees are shown separately and are not part of the share capacity check.
            The sizing payoff is shown only when the requested size is backed and a premium is provided; it assumes
            no assignment fee. Shared scenarios omit available cash and eligible share counts.
          </p>
          <Link className={link} href={calculatorPages.size.path}>Use the options collateral sizing calculator</Link>
        </section>
        <section className="space-y-3">
          <h2 className={heading}>One wheel episode</h2>
          <p>
            The episode starts with one cash-secured put. Buying it back subtracts the closing price and fees.
            At expiration at or above the put strike, the episode ends with no shares. Below the strike, 100 shares
            are bought at the put strike, plus the entered assignment fee. You can hold without a call or model
            opening one covered call after a waiting period. You can buy the call back, mark it open, or let it
            expire. At call expiration above the strike, the shares are sold at that strike less the assignment
            fee. At or below the strike, the shares are kept.
          </p>
          <p>
            Episode P/L adds ending share value to the net cash flow and subtracts the marked liability on any
            open call. For example, a $39 net put credit, a $2,005 purchase debit, a $59 net call credit, and
            $2,195 net sale proceeds produce $288 in modeled P/L. Share P/L uses the purchase debit including
            fees as the cost; if shares are kept, their gain or loss is unrealized. An open call’s unrealized
            P/L is its net opening credit minus the manual liability, without a future closing fee. These are
            economic conventions, not tax treatment. The model covers one cycle, not repeated trading or a backtest.
          </p>
          <Link className={link} href={calculatorPages.wheel.path}>Use the options wheel simulator</Link>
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
