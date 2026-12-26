# Rescue Relay · Make every invite count

[Live simulation](https://rescue-relay.jddunn9.chatgpt.site/) · [Try the held-out comparison](https://rescue-relay.jddunn9.chatgpt.site/#replay) · [Source and tests](https://github.com/James-Dunn/rescue-relay) · [Kaggle notebook](https://www.kaggle.com/code/james7948/rescue-relay-which-invitations-fund-care) · [Video](https://youtu.be/YT_w5grWwFw)

A rescue can review 200 extra invitations this month. A thousand past supporters have agreed to hear from it. Who should get an invitation to fund a night of food, bedding and care?

In a historical test, the fifth selected by Relay accounted for **65.8% of actual donor dollars**. A simple rule using prior gift size captured 60.3%. That difference matters when invitations are scarce. Whether the recipients would have given anyway is a separate question, and Relay gives the rescue a way to test it.

## One campaign, from list to receipt

Pandan Lane Rescue and its café sponsor are fictional. Start on Campaign. Of 1,060 examples, 42 lack permission and 18 were contacted within 30 days. The remaining 1,000 are eligible. The model ranks 160 invitations by expected gift. An open draw gives everyone else a chance at the last 40.

Change a row, switch the strategy or replace the sample with a fictional numeric CSV. The queue changes on your device. You can inspect who loses access, turn off matching and compare the list with a simple rule. A normal donation channel should remain open to everyone.

Open an invitation and try RM20. The café adds RM20, the illustrative fee is RM1.60 and RM38.40 is available for shared care. Matching stops at RM25 per invitation and RM100 in total by default. Only the first simulated successful payment consumes an invitation. Declines release nothing. Reverse the gift in Activity and the sponsor gets its balance back. The rescue still bears the fee.

The donor sees the same amounts regardless of score. The sponsor would receive aggregate totals. No real payment, registration, contact or sponsor integration occurs. Malaysian rescues such as [Second Chance](https://www.secondchance.com.my/contribute/) already offer sponsorship and shared support. Their example makes the mechanism plausible. We have no agreement with them.

## Learning what pays

We used [Karlan and List's randomized US fundraising experiment](https://doi.org/10.1257/aer.97.5.1774) with 50,083 previous donors and 1,034 gifts. The [CC0 deposit](https://doi.org/10.7910/DVN/27853) is documented in [license metadata](https://api.datacite.org/dois/10.7910/dvn/27853). A pinned [research mirror](https://github.com/gsbDBI/ExperimentData/tree/97a11199ba559f01c7b3803a1493ffa08631732e/Charitable/RawData) supplied the CSV during archive downtime. We grouped four pre-letter history fields into bands, kept the offer and response in cents, and counted identical rows. No PetFinder data or live queries were used.

The model uses time since the last gift, gift count, years of giving and prior maximum. Geography, personal attributes and treatment terms are excluded. Five development folds on 22,263 higher-match letters compared direct gift regression, probability times gift size, blends, response classifiers and 21 weighted rules. The winning 44-coefficient log-link regression learns the mean including zeros. The strongest simple rule used the largest prior gift band alone.

Before scoring the other two offer groups we fixed the model and 20% quota. The evaluation averages over tied scores and the open draw. All values below are observed historical US donor dollars per 1,000 invitations before fees and sponsor money.

|Held-out letters|Random|Equal recency, frequency and peak|Highest past gift band|Relay|Difference vs peak with paired 95% range|
|---|---:|---:|---:|---:|---|
|1-for-1 · 11,133 people|937|1,928|2,823|3,084|+261 (+32 to +492)|
|Ordinary · 16,687 people|813|1,916|2,588|2,802|+214 (+79 to +335)|

The matched gain is 9.3%. In a harder follow-up, staff get exact peak amounts and the model still sees bands. The gap narrows to 7.4%. Intervals in the table use 2,000 paired resamples, reranking both policies with fixed models. Uncertainty about a new country or channel is outside those ranges.

A response classifier found slightly more givers in the matched list, 4.90% versus 4.82%, yet captured only US$1,883 per thousand. Ranking by expected money changed the decision.

## Three reasons to hesitate

**Smaller budgets can lose.** Open Evidence and switch to 10% with a match. The peak rule wins by about US$81 per 1,000 invitations. Individual estimates are noisy too. Relay supplies a ranking and never makes a personalized demand.

**Small donors lose visibility.** Past peaks up to US$40 accounted for 47% of the matched group. They got 13% of slots under pure ranking and 18% with the draw. The draw costs about US$113 per thousand invitations. We accept the trade-off, expose it and offer a random policy.

**Capture is different from incremental giving.** Everyone in the study received a letter. A separate analysis uses randomized offers to compare giving a match to Relay's fifth versus the peak rule's fifth, with ordinary letters for everyone else. Estimated extra donor money is US$21 per thousand eligible people. The approximate 95% interval spans −US$29 to +US$71. Additional sponsor spending could raise total receipts, but a fixed pledge might simply run out earlier.

These US mail results cannot establish Malaysian digital performance. The sample maps RM25 to the historical US$50 reference as an illustrative scale. Validate locally before use.

## What it costs

On an Apple M5 Max the browser planned 1,060 rows in a median 0.4 ms and 95th percentile 0.5 ms over 300 warm runs, excluding rendering. The fitted asset is 1,973 bytes. Static delivery could use a [free hosting tier](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). The live prototype runs on ChatGPT Sites and needs no paid inference service. The amounts below are planning assumptions for a future operation.

For 1,000 eligible active supporters and 200 invitations, allow RM25 for production infrastructure, RM20 for one hour of staff time and RM4 for delivery. Add illustrative [card fees](https://stripe.com/en-my/pricing/local-payment-methods) of 3% plus RM1 and a 5% donor reserve. Assume no behavioral boost from ML or sponsorship. Sum over binomial gift counts and a single chance of sponsor availability per campaign, respecting both caps.

|Assumed response × gift|Sponsor chance|Donor RM|Expected sponsor RM|Net RM|
|---|---:|---:|---:|---:|
|0%|0%|0|0|−49.00|
|0.5% × RM10|0%|10|0|−40.80|
|1.5% × RM20|25%|60|14.35|17.55|
|3% × RM25|50%|150|47.19|130.19|

The planning case has a 36.5% chance of loss. If half the donor money after fees shifts from other routes, expected net falls to −RM10.05. These are scenarios. Launch work and partner acquisition are additional.

## The next decision

Use the pilot planner to rehearse random assignment to Relay, the strongest rule and usual care. In the example, RM5 more donated becomes a RM2 loss after costs. Change Relay gifts from RM65 to RM70 and review opt-outs. For a real test, fix sample size and timing in advance, compare all-channel net per assigned supporter, isolate new sponsor cash and track contact burden. A small rehearsal cannot prove uplift. Use a universal offer if resources allow and it performs as well.

Run the notebook on CPU with internet off to train, score and export the browser model and replay. The interface runs locally with opt-outs, limited reviews and expiring quotes. These controls are illustrative. Real use requires secure server settlement, permission records and partner review. Code and materials were developed with OpenAI assistance, including the original animal illustration.
