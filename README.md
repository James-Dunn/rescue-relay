# Rescue Relay

[**Try the live simulation**](https://rescue-relay.jddunn9.chatgpt.site/) · [Historical evidence](https://rescue-relay.jddunn9.chatgpt.site/#replay) · [Kaggle notebook](https://www.kaggle.com/code/james7948/rescue-relay-which-invitations-fund-care) · [YouTube video](https://youtu.be/YT_w5grWwFw)

A rescue can review 200 extra invitations. A thousand previous supporters are eligible. Which list is most likely to fund care?

[Watch the 2m 23s tour](submission/relay.mp4) · [Read the entry](submission/writeup.md) · [Run the CPU notebook](submission/relay.ipynb) · [Check the evidence](docs/evidence.md)

![Rescue Relay campaign planner](submission/media/relay-plan.jpg)

**AI Fur Good · Main and Budget Deployment.** All Malaysian records, payment events and sponsor actions are fictional. No accounts, money, messages, analytics or live integrations. Only enter synthetic examples.

## Run it

Use Python 3 without dependencies from this directory to run the application locally.

```sh
python3 serve.py
```

Visit [Campaign](http://127.0.0.1:8766/), [Evidence](http://127.0.0.1:8766/#replay) or [Pilot](http://127.0.0.1:8766/#pilot). The server binds only to this computer. Stop with Ctrl+C. Use another port with `--port`. Refresh to discard state. For a source checkout with no release directory, run `python3 scripts/release.py` to create the one-file version and archive.

1. Choose **Review 200 invites**. Open a fictional supporter. Simulate RM20. The receipt shows RM38.40 to care. Activity shows RM80 of the RM100 pledge left. Reverse the gift to see the fee loss.
2. In **Evidence**, compare the 20% and 10% matched budgets, then switch to No match. The ranking uses a fitted local model. The historical totals are stored separately. No new row can change the historical trial.
3. Reset the demo. Set the invitation budget to 100. Check the warning and compare the highest past gift rule. Expand **Who could this plan overlook?** to see how many actual selections change. Switch off the pledge in **Match terms** to replay the ordinary offer.
4. Try **Edit audience**. Row 1 with 1 month, 20 gifts, 5 years, peak RM180, permission Yes and 35 days since contact enters Priority at the default 20%. Set permission to No to exclude it. A validated example CSV is available in the editor.
5. Open the [trial rehearsal](http://127.0.0.1:8766/#pilot). Try RM70 instead of RM65 under Relay. A RM2 loss becomes a RM3 advantage against prior peak. Review opt-outs before interpreting the result.

## What is supported

The matched holdout from [Karlan and List](https://doi.org/10.1257/aer.97.5.1774) contains 11,133 past US donors. With the same 20% limit and draw, Relay selected US$3,084 of **historical** gifts per thousand invitations versus US$2,823 for the best development-selected rule. Giving that rule exact prior peaks increases its result to US$2,872. At the 10% matched limit Relay loses. Everyone received a letter, so new income versus silence remains unknown. The separate randomized comparison against the peak policy is inconclusive for donor money.

|Decision|Where to look|
|---|---|
|How training and validation work|[Data](docs/data.md), [protocol](docs/protocol.md), [frozen comparison](docs/freeze.md), [analysis](docs/evidence.md)|
|What the app costs and where it can lose money|[Measured latency and projected MYR](docs/costs.md), [numeric scenarios](results/economics.json)|
|What must happen before a pilot|[Safety, accessibility and pilot design](docs/safety.md)|
|Project media|[Cover](submission/media/relay-cover.jpg), [screens](submission/media), [storyboard](submission/storyboard.md), [captions](submission/relay.srt)|
|Data rights, artwork and disclosure|[Credits](NOTICE.md), [illustration](docs/artwork.md), [software license](LICENSE)|

## Reproduce

The [notebook](submission/relay.ipynb) includes the reduced CC0 inputs and all training, validation, browser export and cost code. Run all cells in a clean Python 3 CPU kernel with NumPy and IPython, internet disabled. The local run checked every exported result in [the run record](results/notebook.json). A fresh CPU run also completed successfully on Kaggle. The notebook writes model.js, trial.js, evaluation.json, stress.json and economics.json in its working directory.

For a development checkout use Python 3.12 and Node 24. This run used Python 3.12.16, NumPy 2.5.5 and Node 24.23.0 on Apple silicon. Installation can require a package registry. The model and local demo work offline. To reproduce the exact tested Python setup, use the following commands from the repository root.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt numpy==2.5.5
.venv/bin/python model/run.py
.venv/bin/python scripts/economics.py
.venv/bin/python -m unittest discover -s tests -v
node --test tests/core.test.js
node scripts/benchmark.js
.venv/bin/python scripts/build_notebook.py
.venv/bin/python scripts/execute_notebook.py
python3 scripts/release.py
```

The model and scenarios require only NumPy and the standard library. Other Python dependencies support notebook construction and execution. The notebook runner starts a temporary loopback kernel. The benchmark updates the timing record, which will vary with hardware and load. Numerical last digits can vary with linear algebra libraries.

- [Model code](model/learn.py) fits and selects models. [Evaluation](model/evaluate.py) runs the locked tests and exports. [Stress tests](model/stress.py) include additional comparators. [Browser core](app/core.js) evaluates weights, replays held-out aggregates and manages the simulation. The app has no framework or web API dependency.
- [Results](results) includes five-fold scores, uncertainty estimates, stress checks, parity values, browser tests and cost assumptions. The browser report is a recorded run. To repeat it, install axe-core using `npm --prefix .work install --ignore-scripts --no-audit --no-fund axe-core@4.14.1` and start `python3 serve.py --qa --port 8783`. Visit [the QA runner](http://127.0.0.1:8783/checks.html) in a foreground tab and read the emitted JSON. QA pages stay outside the app.
- Only for an independent online source rebuild, `python3 model/prepare.py --download` reads the pinned research CSV and checks its digest. Normal reproduction uses the two included numeric files. No PetFinder request or Kaggle login is involved.
- Optional video rebuild with `python3 scripts/film.py` requires FFmpeg with libx264 and drawtext. Set `RELAY_FONT` to a local bold TrueType font if the default Mac font or fontconfig is unavailable. Captures are included.
- The source ZIP contains SHA256SUMS. Verify from the unzipped relay directory with `shasum -a 256 -c SHA256SUMS` before modifying anything. The release builder excludes the local work cache, dependency installs and repository metadata.

The public demo serves the static assets in [app](app). No publishing, payment, mail or Kaggle submission command is included.
