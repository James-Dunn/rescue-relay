from pathlib import Path
from learn import *
from evaluate import *
from stress import stress
root=Path(__file__).resolve().parents[1]
def save(name,obj):
    (root/'results'/name).write_text(json.dumps(obj,indent=2)+'\n')
a=load((root/'model/giving.csv.gz').read_bytes(),json.loads((root/'results/data.json').read_text())['sha256'])
spec,m,s,report=experiment(a)
save('development.json',spec)
save('evaluation.json',report)
save('stress.json',stress(a,s,json.loads((root/'model/peak.json').read_text())))
model_js,replay_js=artifacts(a,m)
(root/'app/model.js').write_text(model_js)
(root/'app/trial.js').write_text(replay_js)
save('parity.json',s['relay'].round(9).tolist())
for k in ['match','ordinary']:
    row=report[k];print(k,row['n'],row['gifts'])
    for label,metric in row['main'].items():
        print(label,round(metric['usd1000'],2),round(metric['capped1000']),round(metric['gift_rate']*100,2),np.round(metric['paired_ci'],1))
print(json.dumps(report['randomized'],indent=1)[:1800])
