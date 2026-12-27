# Options Methodology and Test Plan

Methodology version for Milestone 1: `options-m1-v1`  
Scope: standard physically settled US equity/ETF contracts, user-entered
hypothetical inputs, no live quotes.

This page is the engineering test plan. The public methodology page ships in
Milestone 1 at `/methodology/options`.

## Units and labels

- `S0`: underlying reference price
- `ST`: underlying price at expiration
- `K`: strike per share
- `p`: premium per share
- `C`: covered-call stock reference price, labeled as cost basis or market reference
- `M`: contract multiplier
- `n`: integer contract count
- `F`: modeled fees in dollars
- `D`: calendar days to expiration, used only as context in Milestone 1

Required labels:

- Gross premium is cash received at the modeled opening price, not realized income.
- Premium/collateral is a gross ratio, not a projected or guaranteed return.
- Expiration P/L is a scenario result, not a forecast.
- Bid, midpoint, last, and user-entered premium are different price conventions.
- Delta is not assignment probability.
- Do not default to annualized yield.

## Cash-secured put

Fee-free formulas:

- Gross collateral = `K * M * n`
- Gross premium = `p * M * n`
- Gross premium/collateral = `p / K`
- Breakeven = `K - p`
- Expiration P/L = `[p - max(K - ST, 0)] * M * n`
- Max profit = `p * M * n`
- Max loss at `ST = 0` = `(K - p) * M * n`
- Purchase obligation at strike = `K * M * n`
- Breakeven buffer = `(S0 - breakeven) / S0`

With total relevant fees `F`:

- Breakeven = `K - p + F / (M * n)`
- Expiration P/L subtracts scenario fees once

Golden fixture:

- `K=20`, `p=0.40`, `M=100`, `n=1`, `S0=21`, `D=14`, `F=0`
- Collateral `$2,000`
- Premium `$40`
- Ratio `2%`
- Breakeven `$19.60`
- P/L at `ST=25`: `+$40`
- P/L at `ST=15`: `-$460`
- P/L at `ST=0`: `-$1,960`

Also test `n>1` and nonzero fees.

## Covered call

Assumes the modeled account owns `M * n` eligible shares.

- Covered shares = `M * n`
- Stock reference exposure = `C * M * n`
- Gross premium/reference = `p / C` when `C > 0`
- Expiration P/L = `[(ST - C) + p - max(ST - K, 0)] * M * n - fees`
- Breakeven = `C - p` before fees
- Max expiration P/L = `(K - C + p) * M * n` before fees
- Loss at zero = `(C - p) * M * n` before fees, without truncating a negative result into a misleading profit

Golden fixture:

- `C=50`, `K=55`, `p=1.20`, `M=100`, `n=1`, `F=0`
- Premium `$120`
- Stock reference `$5,000`
- Ratio `2.4%`
- Breakeven `$48.80`
- Max expiration P/L `$620`
- `ST=40`: `-$880`
- `ST=60`: `+$620`
- `ST=0`: `-$4,880`

If share coverage is not confirmed, the UI must say the call is not confirmed
covered. Milestone 1 calculators are hypothetical and should label that
assumption.

## Roll

A roll is a close plus a new open.

Fixture:

- Initial credit `$100`
- Close cost `$250`
- New opening credit `$300`
- One standard contract, fees ignored
- Roll cash flow `+$50`
- Realized P/L on the closed option `-$150`
- New credit `$300` remains unrealized
- New exposure stays open

Also test fee effects, net-debit rolls, and rejected unequal multipliers unless
safely modeled.

## Collateral position sizing

Inputs: available cash or share holdings, strike or share reference, multiplier,
contracts, optional premium.

Outputs: gross cash required, shares required, leftover capacity, and a clear
statement that broker buying power can differ. Do not subtract premium from
gross reserved collateral by default.

## Validation and failure behavior

Reject or block results for:

- empty, non-numeric, NaN, or infinite inputs
- negative prices
- zero or negative strike, multiplier, or contract count
- non-integer contracts
- covered-call reference price `<= 0`
- put breakeven buffer with `S0 <= 0`

Never coerce invalid input to a fake zero result that looks like a successful
calculation. Existing tools currently coerce invalid numbers to `0`; options
calculators should not copy that behavior.

## Test matrix for Milestone 1

| Type | Coverage |
|---|---|
| Golden fixtures | Put, call, roll fixtures above |
| Invariants | Put P/L nondecreasing in `ST`; covered-call P/L capped above strike; fees reduce P/L; quantity scales linearly; no NaN/Infinity |
| Validation | Bad strings, negatives, zero denominators, huge but finite values |
| Share links | Query params contain only calculator inputs |
| UI | Defaults labeled hypothetical; error states; keyboard access; mobile layout |
| SEO | Unique titles, canonicals, sitemap entries for public calculator pages |
| Regression | Homepage, `/stock/AAPL`, existing tools, disclosures, smoke routes |
| Release | `npm test`, `typecheck`, `seo:check`, `build`, `smoke:prod` |

CI currently skips `npm test` and `typecheck`. Milestone 1 should add both to
the Build workflow if the owner agrees; otherwise run them locally and record
the gap.

## Copy rules

Allowed:

- “Hypothetical example”
- “Gross premium / collateral”
- “Modeled expiration P/L”
- “Not investment advice”

Not allowed:

- guaranteed income
- best trade / safest trade
- expected profit
- win rate
- assignment probability from delta
- live or real-time options claims

## Independent review

Before a customer-facing calculator release, fixture arithmetic should be
checked independently of the implementation. If a formula is uncertain, the UI
should fail closed rather than invent a number.
