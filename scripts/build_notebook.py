"""Build the self-contained CPU notebook from checked-in sources."""
from base64 import b64encode
from pathlib import Path
import json,nbformat as nb,textwrap
root=Path(__file__).resolve().parents[1]
cells=[]
def md(s):cells.append(nb.v4.new_markdown_cell(s.strip()))
def code(s,hide=False):
    c=nb.v4.new_code_cell(s.strip())
    if hide:c.metadata.update({'jupyter':{'source_hidden':True},'collapsed':True})
    cells.append(c)
def source(p):
    return (root/p).read_text().split("if __name__")[0].replace("from learn import *","")
md("""# Rescue Relay | Make every invite count
AI Fur Good · Main and Budget Deployment · local prototype

A shelter can afford 200 extra, reviewed appeals for 1,000 eligible returning supporters. Which 200 should it invite? We measure observed historical donor revenue captured under a fixed quota. Then we ask a different question. Would adding a 1:1 match produce more donor money?

**Run all on CPU with internet disabled.** No attachments, keys, accounts or proprietary runtime. Training, evaluation and both browser exports use Python and NumPy. The planner and checkout are simulated. Results in historical US dollars are separate from hypothetical ringgit scenarios.

## 1 · A fundraising outcome we can actually score

Dean Karlan and John A. List, [Does Price Matter in Charitable Giving?](https://doi.org/10.1257/aer.97.5.1774), American Economic Review, 2007. Credit the [CC0 data deposit](https://doi.org/10.7910/DVN/27853) and [license metadata](https://api.datacite.org/dois/10.7910/dvn/27853). We used the [research mirror](https://github.com/gsbDBI/ExperimentData/tree/97a11199ba559f01c7b3803a1493ffa08631732e/Charitable/RawData). The distributed histogram is a reduced derivative. No PetFinder data or personal identifiers are required.

The experiment assigned offers to 50,083 prior US donors. Every donor received a letter. We train only on 2:1 and 3:1 offers. The primary 1:1 and ordinary letter groups are untouched by training or tuning. These are different randomized arms at one charity in a single campaign. This does not establish a digital effect in Malaysia.

Only four pre-appeal features enter the model. Bin months since last gift, previous gift count, years since first gift and largest past gift. Missing recency and history length (one value each) use the longest bands. Ignore all donor demographics, geography, treatment terms and aggregate response fields. Convert the recorded outcome to cents. Group identical feature, arm and outcome tuples. Numeric CSV columns are four zero-based bands, arm (0 ordinary, 1 to 3 match ratio), gift cents and multiplicity. The repository includes the transformation script and source checksums.""")
code("""from pathlib import Path
import base64, platform
"""+source('model/learn.py')+"""
print(platform.python_version(), np.__version__)
print('Inclusive lower bounds', BANDS)""")
raw=b64encode((root/'model/giving.csv.gz').read_bytes()).decode()
blob='\n'.join(repr(v) for v in textwrap.wrap(raw,96))
digest=json.loads((root/'results/data.json').read_text())['sha256']
code("packed=base64.b64decode((\n"+blob+"\n))\ndata=load(packed,'"+digest+"')",True)
code("""dev=data[data[:,1]>=2]
assert len(dev)==22263 and len(data)==50083
print('Rows per arm',np.bincount(data[:,1]))
print('Development size, gifts',len(dev),int((dev[:,2]>0).sum()))""")
md("""## 2 · Learn gift value

The primary metric is historical donor dollars per thousand invitations. Every policy can invite 20% of each test arm, rounded down. Put 80% of invitations into priority order, reserve the rest for a uniform draw from everyone left. Average over boundary ties and the open draw. No lottery seed is selected for performance.

Use five seeded development folds to compare 36 value specifications, 12 response classifiers and 21 simple recency, frequency and peak-gift combinations. In addition to a two-part model and its blend with a direct fit, learn the expected gift including zero with a log link. The loss is a penalized Poisson quasi-likelihood on dollars divided by 50. We need a conditional mean, without a Poisson distribution assumption on money. Newton updates use aggregated counts and totals. Compare standardized log features, curvature and interactions, and band-specific intercepts. Scaling uses the full grid of possible inputs.

The selection, treatment split and quota were written down locally before scoring. This is an internal record, not an independent preregistration.""")
code("""choices=tune(dev)
for k in ('model','response','rfm'):print(k,choices[k])
print('Development only')
for family in ('direct','blend','two','p','rule'):
    best=next(t for t in choices['trials'] if t['spec'][0]==family)
    print(best['spec'],round(best['mean'],2),np.round(best['folds'],1))
assert choices['model']==['direct','band',60]
assert choices['rfm']==['rule',0,0,5]""")
md("""## 3 · Locked tests and uncertainty

Refit on development. On each held-out arm use 2,000 paired bootstrap samples, reranking both policies and recomputing the quota on each. The intervals condition on the fit, assume exchangeable supporters within arm, integrate over lottery results and omit model selection and external shifts. Different budgets and capped outcomes are sensitivity checks. A negative gain favors the comparator.""")
code(source('model/evaluate.py'))
code("""spec,m,s,results=experiment(data)
for k in ('match','ordinary'):
    out=results[k]
    print(k, out['n'],'recipients |',out['gifts'],'gifts | historical USD',out['gross_usd'])
    print('strategy    USD/1k   gave   dollar share    capped/1k    delta interval')
    for name,v in out['main'].items():
        if name=='tuned': continue  # identical to peak
        print(f"{name:10s} {v['usd1000']:8.2f}  {v['gift_rate']:5.2%}    {v['capture']:6.2%}     {v['capped1000']:8.2f}    {np.round(v['paired_ci'],1)}")
    print('All-row RMSE, mean vs model',out['mean_baseline_rmse'],out['model_rmse'])
    print('Quintiles, size / predicted / actual / gifts')
    print(np.round(out['quintiles'],3))
Path('evaluation.json').write_text(json.dumps(results,indent=2))""")
code("""from IPython.display import HTML,display
for k in ('match','ordinary'):
    bars=[]
    for q,metrics in results[k]['budgets'].items():
        gap=metrics['relay']/metrics['peak']-1
        color='#993817' if gap<0 else '#493aa4'
        bars.append(f'<tr><td>{float(q):.0%}</td><td>{metrics["relay"]:,.0f}</td><td>{metrics["peak"]:,.0f}</td><td style="color:{color}"><b>{gap:+.1%}</b></td></tr>')
    display(HTML('<h4>'+k+' · donor USD per 1,000 invitations</h4><table><tr><th>Capacity</th><th>Relay</th><th>Prior peak</th><th>Difference</th></tr>'+''.join(bars)+'</table>'))""")
md("""The primary comparison is +9.3% over peak and the ordinary arm is +8.3%. Both paired 95% ranges exclude zero at the selected quota. The model loses at 10% with a match. A response-only classifier finds slightly more gifts but captures fewer dollars. High-value ranks are informative even when exact gift forecasts are unreliable. We avoid projecting individual amounts in the product.

### Diagnostics after looking at the results
Keep the model fixed. Try a manual one-year filter with peak and frequency tie breakers, let the peak rule skip the draw, realize 400 different lotteries per arm, zero the contribution of the single most favorable observation and permute outcomes within prior-peak bands 999 times. The permutation diagnostic asks whether the remaining association is stronger than one would expect under within-band exchangeability. It is exploratory.""")
code(source('model/stress.py'))
md("""A second check lets the simple rule see the exact previous gift maximum. Three aggregate totals above, at and below the cutoff for each lottery setting come from the same research CSV via prepare.py. The learned policy still gets only bands. We also break peak-band ties by recency and directly contrast the two policies using the randomized offers.""")
code("peak_audit="+(root/'model/peak.json').read_text()+"""checks=stress(data,s,peak_audit)
for k in ('match','ordinary'):
    print(k,checks[k])
    print('Small-peak representation in selected list',results[k]['main']['relay']['prior_small'])
Path('stress.json').write_text(json.dumps(checks,indent=2))""")
md("""The matched edge falls to 7.4% against exact prior peaks with the same lottery. The simple banded rule with recency breaking ties reaches US$2,883 per 1,000. These are follow-up checks.

Smaller historical donors remain underrepresented. On the matched test their share is about 47% overall, 18% in the guarded selection and 13% without exploration. The draw reduces concentration and costs some historical yield. Do not use this for decisions about individual animal care or access to donation services.

## 4 · Randomized offer versus targeting

Compare one-for-one with ordinary letters using a common selection rule on the pooled holdout. Estimate arm differences in average donor money or gift count per 1,000. The policy contrast assigns the 1:1 offer to the selected fifth versus a random fifth, leaving the others ordinary. It is the selected share times the difference between the selected and population offer effects. Independent-arm linearized errors treat the weight function as fixed. These descriptive intervals omit common thresholds, interference, delivery differences and sponsor exhaustion.

The bonus column models a **hypothetical** additional dollar per donated dollar up to US$50 per gift, with no total cap. It is a sensitivity calculation. No sponsor payout data were used. The app separately enforces a hard total in RM.""")
code("""for metric,tests in results['randomized'].items():
    print(metric)
    for name,stat in tests.items():print(name,round(stat['estimate'],2),np.round(stat['ci'],2))
print('Policy advantage over prior-peak instead of random, per thousand eligible')
print(checks['relay_vs_peak_offer_policy'])""")
md("""The donor-only policy contrast is roughly +US$43 per 1,000 eligible people, with an interval spanning zero. Against banded prior peak the corresponding donor effect is +US$21 (approximately −29 to +71). The modeled sponsor component dominates the combined gain and costs the sponsor money. No universal match or no-contact experiment was observed. The pilot planner in the demo illustrates how to compare all-channel receipts and costs prospectively.

## 5 · Browser exports
Only aggregate evidence goes to the replay. Changing the holdout outcomes cannot change the learned coefficients.""")
code("""js,trial=artifacts(data,m)
Path('model.js').write_text(js)
Path('trial.js').write_text(trial)
assert len(m['coefficients'][2])==44 and len(s['relay'])==2688
print('Model bytes',len(js.encode()),'replay bytes',len(trial.encode()))
changed=data.copy()
changed[changed[:,1]<2,2]=0
assert artifacts(changed,m)[0]==js
print('Example bands and relative ranking signal')
for b in ([0,4,2,5],[6,1,4,2]):
    print(b,round(s['relay'][np.ravel_multi_index(b,SHAPE)],3))""")
md("""## 6 · Costs and scenarios

One thousand eligible monthly supporters, 200 extra invitations, no imported lift. Model one capped sponsorship per campaign and a binomial number of completed gifts. Use [Malaysia card pricing](https://stripe.com/en-my/pricing/local-payment-methods) as an example, a 5% gross reserve and RM49 for infrastructure, staff and delivery. Static hosting alone could be free on [Cloudflare](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). All prices and response rates are assumptions for a hypothetical pilot.""")
code(source('scripts/economics.py'))
code("""rows=projection()
for x in rows:
    print(x['case'], 'after costs RM',round(x['after_cost'],2),'chance of a loss',round(x['risk_of_loss'],3),'half displaced RM',round(x['half_displaced'],2))
Path('economics.json').write_text(json.dumps(rows,indent=2))""")
md("""The planning case leaves RM17.55, or −RM10.05 if half of donor net shifts from existing channels. Test before scaling. Randomize locally against the best simple rule and usual outreach with the normal donation link open to all. Count net receipts across every channel, sponsor additions separately, opt-outs and staff time. This prototype moved no money and contacted nobody.""")
for i,c in enumerate(cells):c.id=f'relay-{i:02d}'
doc=nb.v4.new_notebook(cells=cells,metadata={'kernelspec':{'name':'python3','display_name':'Python 3','language':'python'}})
nb.validate(doc)
nb.write(doc,root/'submission/relay.ipynb')
print('Built',len(cells),'cells')
