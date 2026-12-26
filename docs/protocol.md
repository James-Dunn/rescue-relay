# Evaluation plan • Relay

Recorded locally before comparing predictions to outcomes. This is a design note, not an independent registration. The source dimensions, descriptive distributions and published aggregate result were known. Previous Nightlight tests used unrelated data.

## Decision and split

Each eligible supporter has previously given, agreed to occasional campaign updates and cleared all consent, cool-down and review rules. A rescue chooses a fixed number of additional sponsored invitations. The ordinary giving link stays available to everyone. Money is never due for a click or message. We rank the likely gross gifts in response to a fixed invitation budget. A partner could instead match all gifts. Report that alternative and its limits.

Use the randomized US Karlan–List experiment. Development uses only the two-for-one and three-for-one arms. Freeze the ranking and selection policy before evaluating it on the unseen one-for-one arm (primary) and the ordinary letter (replication). This is transport across randomized offers in one organization and year. No claim of temporal or geographic validation.

Primary measure is **observed donor dollars per 1,000 invitations** when inviting 20% of a held-out arm. Count gift revenue alone, before simulated fees or matching. Compare to the expected random sample, most recent, highest prior amount, highest frequency, equal-weight recency/frequency/monetary score and a validation-tuned weighted rule. Include budget sensitivity at 10%, 30% and 50%, response rate, gift capture, capped-gift sensitivity and a model trained only on response. Use prior donation history only. No geography, protected characteristics, future outcomes or community-level response variables enter the features. Break ties without outcomes. Use paired resampling of held-out records and rerank at fixed capacity. Intervals are descriptive, conditional on training. Report losses and unstable estimates.

Test a small two-part regularized model of response and conditional gift size plus a direct value model on development folds, using predicted dollar yield for selection. Reserve some attention for discovery to avoid a permanent lockout. Report the cost of this guard. Do not choose a new recipe by looking at the two held-out arms.

## What the test cannot establish

All historical participants received a letter. These comparisons cannot identify the incremental effect of contacting someone versus staying silent. Estimate the randomized effect of offering one-for-one matching instead of the ordinary letter on held-out people with the same score rule, including donor-only dollars. Separately report sponsor cash under explicit assumptions. An equivalent unconstrained public match is a meaningful alternative. No real gifts, messages, partner commitments or participants in this product.

The working interface uses only synthetic templates or non-identifying grouped counts on the device. A local test with opt-in supporters should randomize the policy against the best simple rule and a normal experience, measure all-channel net receipts after refunds, and check displacement, unsubscribes, staff time and equity before any claim about added income.
