# Cost of one monthly drive

One active user means one eligible returning supporter in that month's addressable audience. This example has 1,000 such supporters after exclusions, one rescue, 200 extra invitations and one drive. It counts no income from the usual donation link. The static delivery estimate conservatively allows two full visits per active user even though only a fifth are selected.

## Measured on a Mac with Apple M5 Max

|Work|Observations|Median|95th percentile|
|---|---:|---:|---:|
|Browser single-score time, averaged within runs of 500|120 batches|0.0002 ms|0.0004 ms|
|Browser full 1,060-row plan with filtering, scoring, sorting and draw|300|0.40 ms|0.50 ms|
|Node single score|60,000|0.000125 ms|0.000167 ms|
|Node full plan|1,000|0.301 ms|0.362 ms|

The [browser](../results/browser.json) used a Chromium 159 user agent and warmed up over 20 batches and 30 plans. [Node 24.23.0](../results/latency.json) warmed up over 10,000 scores and 100 plans. The browser cycled four invitation budgets. These are compute timings. Small single-score results are especially sensitive to timer resolution and optimization. Page loading, DOM updates, file parsing, messaging and financial processing are excluded. Physical low-end phones remain unmeasured.

The full application has 12 runtime assets totaling 606,237 bytes before transfer compression. Of these, 1,973 bytes are model parameters, 36,370 bytes are historical replay aggregates and 396,202 bytes are the illustration. Two uncached loads per supporter mean about 1.21 GB and 24,000 asset reads. The bundled one-file version is larger due to base64. No paid API or remote inference is needed.

## Assumptions in MYR

- Local simulation has zero incremental vendor spend. For a public demo, [Cloudflare static assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) illustrate a possible free path for this scale. No hosting account was created. The amount of actual production service needed depends on the partner.
- For a small live service **reserve RM25** per 1,000 monthly active supporters toward hosting, an authoritative ledger, monitoring and backups. This is an allowance, without a price guarantee. Add **RM20** for one coordinator hour and **RM4** for 200 reviews or deliveries at RM0.02 each. Fixed and outreach costs total **RM49**. A second staff hour takes the planning net below zero. There is no development, legal, localization, sponsor-acquisition or compliance amortization here.
- Model domestic payment processing as 3% plus RM1 per successful gift, using [Stripe Malaysia pricing](https://stripe.com/en-my/pricing/local-payment-methods) as an example. Round to sen per gift. The sponsor would settle separately with no processing cost assumed. Deduct a further 5% of gross donor cash for refunds, disputes and other losses. A returned gift still costs a fee in the UI. Recheck taxes, rates, settlement terms and reserves before a pilot.
- The number of gifts follows a binomial distribution with 200 independent attempts and a fixed gift size in each scenario. Sponsor availability is one independent draw per campaign. If available, the sponsor pays the lesser of RM100 and the number of gifts times the lesser of gift size and RM25. A click never pays. Sum over all 201 counts and both sponsorship states. Do not multiply the expected gift count by an uncapped bonus. No behavioral lift from ML or matching and no extrapolation of US dollar levels.

|Scenario|Gift rate × amount|Sponsor chance|Gifts expected|Donor RM|Match RM|Fees RM|Care RM|After costs and reserve RM|Chance of loss|
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
|No gifts|0%|0%|0|0|0|0|0|−49.00|100%|
|Slow|0.5% × 10|0%|1|10|0|1.30|8.70|−40.80|99.94%|
|Planning|1.5% × 20|25%|3|60|14.35|4.80|69.55|17.55|36.53%|
|Strong|3% × 25|50%|6|150|47.19|10.50|186.69|130.19|3.78%|

Planning gross receipts including sponsorship are RM74.35. Total expected costs including variable fees and reserve are **RM56.80 per 1,000**, leaving RM17.55 or about 24% of gross receipts. Funds go to rescue care. There is no platform commission. The planning mean is fragile, with a 4.87% chance of zero gifts and 4.59% unconditional chance of exhausting the sponsor. With RM20 gifts, each unassisted payment contributes RM17.40 after fees and reserve, requiring three gifts to cover RM49. No sponsor lowers planning net to RM3.20. If half of donor cash after fees simply displaces existing donations, net falls to **−RM10.05** even with the expected match. If sponsorship displaces a pre-existing pledge too, subtract that separately.

At the same rate and gift size, a purely illustrative 9.26% gain on RM60 is only RM5.56 before costs. This sensitivity is excluded from the forecasts. An extra 17 minutes of staff time at RM20 per hour would consume it. Free scoring helps, but only all-channel net funds can justify the workflow.

[Scenario program](../scripts/economics.py) · [Full numerical output](../results/economics.json) · [Reproduction instructions](../README.md)
