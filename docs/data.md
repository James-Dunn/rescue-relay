# Data and reproducibility

Reviewed on 26 December 2026 UTC. All inputs necessary for the demonstration, notebook and experiments are included. No live PetFinder content, app records, Kaggle starter data, scraped listings, proprietary models or account credentials are used.

## Source and permission

Dean Karlan and John A. List, [Does Price Matter in Charitable Giving? Evidence from a Large-Scale Natural Field Experiment](https://doi.org/10.1257/aer.97.5.1774), American Economic Review 97(5), 2007. The authors' [Harvard Dataverse deposit](https://doi.org/10.7910/DVN/27853) was published in 2014. The [saved rights excerpt](../results/license.json) is available offline. The [machine-readable DOI record](https://api.datacite.org/dois/10.7910/dvn/27853) lists open access and [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). That dedication applies to the research data. The paper, logos and third-party scripts are outside this redistribution.

The primary archive was unavailable during retrieval. See [archive status](https://support.dataverse.harvard.edu/status). We used the research CSV in [gsbDBI ExperimentData at commit 97a1119](https://github.com/gsbDBI/ExperimentData/tree/97a11199ba559f01c7b3803a1493ffa08631732e/Charitable/RawData). Its cleaning script documents the path from AER merged.dta to charitable.csv. We rely on that provenance and the original data dedication. We did not independently compare each record to the original deposit. No third-party cleaning code is copied.

[prepare.py](../model/prepare.py) pins the CSV SHA-256 and validates the observed donation indicator against the amount and the full row count. The [manifest](../results/data.json) records URL, hashes, bands and missing values. An optional online rebuild uses the pinned CSV and exits on a changed digest. Normal work uses only the reduced local histogram. No network access is needed for training or inference.

## Reduction

There are 50,083 earlier donors to a US organization in a 2005 direct-mail experiment. All received letters. Exactly 1,034 gave. Store only pre-letter history bands, randomized offer group, the response in cents and the count of identical tuples. This gives 5,412 histogram rows in [giving.csv.gz](../model/giving.csv.gz). Expanding the counts generates the experiment input. Zero gifts are kept. No identity, free text, location, demographics, environmental features, offer text or aggregate response fields enter the fit.

|Input in CSV|Interpretation|Inclusive lower bounds|
|---|---|---|
|mrm2|Months since most recent donation|0, 3, 6, 9, 12, 18, 24, 36|
|freq|Previous gift count|0, 2, 3, 5, 9, 16, 31|
|years|Years of giving history|0, 1, 2, 4, 7, 11|
|hpa|Highest prior gift in US dollars|0, 21, 31, 41, 61, 86, 121, 201|

An absent or negative recency and tenure value occurred once each. Both go to the last band for their field. The four zero-based indices are followed by offer group, outcome cents and multiplicity. Offer group is treatment + treat_ratio2 + 2 × treat_ratio3. Group 0 is ordinary, 1 is 1-for-1, 2 and 3 are higher matches. The outcome comes from out_amountgive. Only the outcome check uses out_gavedum. The [extra comparator](../model/peak.json) retains three pairs of population count and donation total above, at and below the exact prior-gift cut for each of two quotas per arm. It is excluded from training.

[model.js](../app/model.js) contains fitted weights and scales. [trial.js](../app/trial.js) contains held-out aggregates by profile and arm for the evidence panel. Each row gives cell index, population, donation cents, positive count and cents after clipping individual gifts to US$50. Some cells may have count one. This is data minimization, with no formal anonymity guarantee. Never use these tuples to identify people or combine them with outside records. Never use this method to publish private donor records.

## Fictional rescue data

[core.js](../app/core.js) generates 1,060 rows with seed 408. It samples plausible bounded histories from fixed lists, constrains gift count and months using tenure, then assigns 42 no-permission and 18 recent-contact examples. There are no synthetic donation labels in training or testing. The campaign draw uses seed 551, the example pilot starts at 20261226 and the economic scenarios use exact probability sums. Numeric CSV fields are months, gifts, years, peak_rm, permission, days_since_contact. The local illustration maps a prior RM25 gift to the US$50 band reference. This is an unvalidated scale choice, unrelated to currency exchange. Rankings could change after local calibration.

Pandan Lane Rescue, Kopi House, the people in the planner, sponsor balance, night fund, pilot totals and checkout are fictional. No partner approval or donor interest is implied. See [artwork](artwork.md), [usage boundaries](safety.md) and [licenses](../NOTICE.md).
