# What the model changes

**At the chosen 20% invitation limit, Relay's list contained 9.26% more historical donor dollars than the best development-selected rule on the same inputs.** It would be wrong to claim 9.26% new money. Everyone received an appeal in this experiment. The distinction matters most if the people at the top would have donated anyway.

[Data](data.md) · [Local evaluation plan](protocol.md) · [Decision freeze](freeze.md) · [All development folds](../results/development.json) · [Main results](../results/evaluation.json) · [Post-test checks](../results/stress.json) · [Run the notebook](../submission/relay.ipynb)

## Decision, model and split

Keep the usual channel available. Use a fixed number of additional reviewed invitations. Select the top 80% of that quota, then draw the remainder uniformly from everyone left. The draw is fixed for a reproducible live demo. The evaluation integrates over tied ranks and draw probabilities. Capacity rounds down and draw size rounds to the nearest whole invitation. The same allowance applies to each primary ranking, including the comparator. No outcomes influence the tie break.

Model four fields known before contact. Standardize the logs of representative values over the fixed grid of 2,688 possible profiles. Add four squares, six pairwise products, 29 band indicators and an intercept. For expected gift in units of US$50 fit a log-link mean on all rows, including zeros. Newton updates minimize the sum of exp(score) minus observed units times score, plus half the penalty times the squared norm of the 43 non-intercept coefficients. This uses Poisson quasi-likelihood for the mean without equating the variance to the mean. The browser evaluates 50 × exp(score) only for relative order. It never displays an individualized ask.

Only 22,263 higher-ratio recipients with 505 positive outcomes informed fitting and selection. Five development folds compared 36 direct, two-part or blended value fits, 12 response-only fits and 21 weight combinations on mid-percentiles of recency, gift count and prior peak. We selected direct value with all terms and penalty 60. The strongest simple weighting used peak alone. The response classifier maximizes predicted probability when ranking. Development chooses its specification by captured dollars too. The winning recipe and rule were recorded locally before the held-out comparison. This was an internal design record without independent registration.

|Held-out offer|People|Gifts|Selected|Total USD in arm|Share of USD captured by Relay|
|---|---:|---:|---:|---:|---:|
|1-for-1, primary|11,133|231|2,226|10,428|65.84%|
|Ordinary, replication|16,687|298|3,337|13,571|68.9%|

These are randomized offer groups in one historical campaign. Neither is a time holdout, separate organization or digital trial. Validation examples with the same coarse features as training examples are expected. Without identities we cannot independently audit household duplication. The public study, count summaries and general treatment result were known.

## Historical donor USD per 1,000 invitations

Compute the sum of inclusion probability × actual gift, divide by invitation count and multiply by 1,000. No sponsor dollars or assumed response multiplier. For example, in the matched group the priority list has 1,781 slots and the remaining 445 are shared across 9,352 people. The matched Relay total is about US$6,866 in expectation over ties and the draw.

|Selection at 20%|1-for-1|Ordinary|
|---|---:|---:|
|Random sample|936.67|813.27|
|Most recent|1,615.76|1,219.02|
|Most frequent|1,506.85|1,208.86|
|Equal recency, frequency and monetary score|1,928.36|1,916.37|
|Response-only logistic model|1,882.58|2,212.70|
|Highest prior gift band, also the tuned rule|2,823.07|2,587.94|
|**Relay**|**3,084.44**|**2,801.60**|
|Difference versus tuned rule|+261.37 (+9.26%)|+213.66 (+8.26%)|
|Paired 95% bootstrap range for the difference|+31.59 to +492.04|+78.98 to +334.87|

Within each arm, 2,000 resamples of people with replacement reapply both quotas and rerank on the same records. We quote the 2.5th and 97.5th percentiles. This conditions on fitted scores, assumes exchangeable people, averages lottery noise away and omits training uncertainty, individual clusters, multiple-comparison adjustment and changes in population. Only the primary quota and comparator carry primary weight.

**Error and exploitation limits.** On the matched arm Relay found 4.82% positive gifts against 3.43% for the peak rule. The response model found 4.90% but collected far fewer historical dollars. Individual prediction remains noisy. Matched RMSE improved only from US$9.34 for the development mean to US$9.25. The fourth score quintile averaged US$0.98 predicted against US$0.48 observed. The highest averaged US$2.66 predicted against US$3.20 observed. Ordinary-arm predicted mean was US$0.98 against US$0.81 observed. Avoid individual forecasts and revenue promises.

|Capacity|Matched Relay|Matched peak|Ordinary Relay|Ordinary peak|
|---|---:|---:|---:|---:|
|10%|3,697.65|**3,778.41**|3,941.01|2,575.82|
|20%|3,084.44|2,823.07|2,801.60|2,587.94|
|30%|2,284.51|2,088.33|2,067.85|1,877.03|
|50%|1,538.88|1,412.57|1,391.71|1,282.51|

The matched 10% comparison **loses 2.14%**. The planner shows a warning at that budget. Capping every observed matched gift at US$50 gives 1,781.68 versus 1,484.96 at 20%. Peak donors alone do not explain the primary result.

## Additional tests after seeing the headline

|Alternative benchmark at 20%|Matched|Ordinary|
|---|---:|---:|
|Active in last year first, then peak band and frequency|2,786.70|2,458.37|
|Peak band with recency breaking ties|2,882.92|2,649.48|
|Exact previous maximum with draw|2,872.00|2,649.48|
|Exact previous maximum without draw|2,944.39|2,660.07|

Even granting exact amounts to the simple rule leaves a 7.40% matched advantage for Relay with a common draw. Grant the comparator all slots without a draw and the gap is 4.76%. No paired intervals are claimed against these exact-amount aggregates. At the main quota, matched and ordinary dollar advantages after zeroing the single most favorable contribution were US$218.59 and US$197.96. Selection was held fixed for this check. Across 400 realized lottery and tie-break pairs on each fixed test arm Relay never lost to the banded rule. Those draws are not 400 independent trials. Shuffling gifts within peak band 999 times yielded an exploratory one-sided permutation p of 0.001 per arm. No follow-up check changed the model.

**Who is left out?** Prior peaks up to US$40 describe 46.85% of the matched group. Their share among invitations is 11.15% for banded peak, 12.58% for Relay without a draw and 18.34% with a draw. The reservation costs US$113.22 per 1,000 historical invitations versus using all Relay ranks. A draw softens concentration but cannot guarantee representation. Report it and offer random selection. The app lets staff inspect this trade-off on fictional rows. Never condition the public donation link, animal care, benefits or ordinary updates on score.

## The randomized question

Use a common selection rule on pooled test features before reading gifts. Compare the 1-for-1 and ordinary outcomes using arm-normalized selection weights. To compare policies, multiply the difference in their estimated offer effects by the invitation share. Other people receive ordinary letters in both policies. Compute variance on within-arm differences of the two weighted influence terms before adding the independent arm variances. The approximate 95% intervals use a normal approximation conditional on the pooled weights and fit. They omit threshold sampling, household effects, spillovers, sponsor exhaustion and treatment differences beyond the bundled offer.

|Question per 1,000 eligible people|Donor dollars|Approximate 95% interval|
|---|---:|---:|
|1-for-1 versus ordinary for everyone|+123.41|−89.89 to +336.70|
|Allocate matched fifth by Relay versus random|+43.38|−112.25 to +199.01|
|Allocate matched fifth by Relay versus banded peak, exploratory|+21.16|−28.83 to +71.14|

If a sponsor additionally pays up to US$50 per matched gift with unlimited total funds, the Relay versus peak contrast adds US$63.43 of modeled sponsor spend. The combined difference is US$84.59 (approximate interval +8.93 to +160.25). Against random the sponsor term is US$230.95 of a combined US$274.33. The positive combined ranges mainly reflect a larger sponsor bill. Holding actual sponsor spend constant removes that advantage. These sensitivities are distinct from the RM100 demo cap.

**Decision.** It is defensible to test a better list under a real constraint. These results cannot establish extra donations versus silence, a successful appeal for animals or a return from digital messaging in Malaysia. Use the [local pilot design](safety.md) before claiming incremental value.
