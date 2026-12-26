"""Evaluation functions. Import learn first in notebook."""
from learn import *
def dollars(d,w):
    y=d[:,2]/100
    n=w.sum()
    return dict(usd1000=float(w@y/n*1000),gift_rate=float(w@(y>0)/n),
        capped1000=float(w@np.minimum(y,50)/n*1000),capture=float(w@y/y.sum()),
        prior_small=float(w@(CELLS[d[:,0],3]<=2)/n),
        invites=int(round(n)))

def groups_for_boot(scores,d):
    # Collapse tied observations while re-running the quota in each resample.
    return {k:np.unique(np.round(v[d[:,0]],10),return_inverse=True)[1].ravel()
            for k,v in scores.items()}

def rerank(idx,b,y,top,k):
    counts=np.bincount(idx,weights=b)
    sums=np.bincount(idx,weights=b*y)
    above=np.cumsum(counts[::-1])[::-1]-counts
    sel=np.clip((top-above)/np.maximum(counts,1),0,1)
    return (sel+(1-sel)*(k-top)/(len(idx)-top))@sums*(10/k)

def arm(d,scores,reps=2000):
    n=len(d);k=n//5;top=k-round(k*.2)
    main={key:dollars(d,allocate(v,d[:,0],.2,.2)) for key,v in scores.items()}
    sensitivity={}
    for quota in [.10,.20,.30,.50]:
        sensitivity[str(quota)]={key:float(rate(d,v,quota,.2)) for key,v in scores.items()}
    pure=dollars(d,allocate(scores['relay'],d[:,0],.2,0))
    rng=np.random.default_rng(8293)
    gr=groups_for_boot(scores,d)
    y=d[:,2].astype(float)
    values=np.empty((reps,len(gr)))
    for j in range(reps):
        b=np.bincount(rng.integers(n,size=n),minlength=n)
        values[j]=[rerank(idx,b,y,top,k) for idx in gr.values()]
    for i,(key,idx) in enumerate(gr.items()):
        record=main[key]
        diff=values[:,0]-values[:,i]
        assert abs(rerank(idx,np.ones(n),y,top,k)-record['usd1000'])<1e-6
        record.update(gain=main['relay']['usd1000']/record['usd1000']-1,
            delta=main['relay']['usd1000']-record['usd1000'],
            paired_ci=np.quantile(diff,[.025,.975]).tolist())
    return dict(n=n,gifts=int((y>0).sum()),gross_usd=float(y.sum()/100),main=main,
                budgets=sensitivity,pure=pure,bootstraps=reps)

def effect(d,v):
    # Compare randomized assignments using common pre-outcome weights.
    w=allocate(v,d[:,0],.2,.2)
    cap=w.mean()
    out={}
    for kind in ['donor','bonus50','combined','conversion']:
        parts=[]
        for arm_id in [0,1]:
            mask=d[:,1]==arm_id
            y=d[mask,2]/100
            match=arm_id*np.minimum(50,y)
            value={'donor':y,'bonus50':match,'combined':y+match,'conversion':(y>0).astype(float)}[kind]
            weight=w[mask]/w[mask].mean()
            mu=np.mean(value*weight)
            resid=weight*(value-mu)
            gain=cap*(mu-value.mean())
            delta=cap*(resid-(value-value.mean()))
            parts.append((np.array([value.mean(),mu,gain]),np.var(np.stack([value,resid,delta]),axis=1,ddof=1)/mask.sum()))
        est=(parts[1][0]-parts[0][0])*1000
        err=np.sqrt(parts[1][1]+parts[0][1])*1000
        out[kind]={k:dict(estimate=float(e),ci=[float(e-1.96*s),float(e+1.96*s)]) for k,e,s in
                   zip(['all','selected','policy_minus_random'],est,err)}
    return out

def experiment(data,reps=2000):
    dev=data[data[:,1]>=2]
    spec=tune(dev)
    assert spec['model']==['direct','band',60] and spec['rfm']==['rule',0,0,5]
    m,s=fixed(dev,spec)
    results={}
    for val,name in [(1,'match'),(0,'ordinary')]:
        d=data[data[:,1]==val]
        report=arm(d,s,reps)
        y=d[:,2]/100
        p=s['relay'][d[:,0]]
        report.update(pred_mean=float(p.mean()),observed_mean=float(y.mean()),
            mean_baseline_rmse=float(np.sqrt(np.mean((y-dev[:,2].mean()/100)**2))),
            model_rmse=float(np.sqrt(np.mean((y-p)**2))))
        bins=np.array_split(np.argsort(p),5)
        report['quintiles']=[[len(i),float(p[i].mean()),float(y[i].mean()),int((y[i]>0).sum())] for i in bins]
        results[name]=report
    results['randomized']=effect(data[data[:,1]<=1],s['relay'])
    results['randomized_peak']=effect(data[data[:,1]<=1],s['peak'])
    return spec,m,s,results

def artifacts(a,m):
    x=basis('band')
    # Compute the scaling constants again for the browser, without a score table.
    scales=[]
    for j,v in enumerate([[1,4,7,10,14,20,29,43],[1,2,3.5,6.5,12,22,43],
                          [0,1,2.5,5,8.5,15],[15,25,35,50,75,100,150,250]]):
        p=np.log(np.array(v)+(1 if j in (0,2) else 0))
        full=p[CELLS[:,j]]
        scales.append(((p-full.mean())/full.std()).round(10).tolist())
    r=ranks(a[a[:,1]>=2])
    basis_ranks=[r[i,np.unique(CELLS[:,j],return_index=True)[1]].round(10).tolist() for i,j in enumerate([0,1,3])]
    params=dict(version=1,shape=list(SHAPE),z=scales,beta=m['coefficients'][2].round(10).tolist(),
                response=m['coefficients'][0].round(10).tolist(),ranks=basis_ranks)
    reduced={}
    for arm_id,key in [(1,'match'),(0,'ordinary')]:
        d=a[a[:,1]==arm_id]
        def bc(w):return np.bincount(d[:,0],weights=w,minlength=len(x)).astype(int)
        counts=bc(None)
        reduced[key]=np.c_[np.arange(len(x)),counts,bc(d[:,2]),bc(d[:,2]>0),bc(np.minimum(d[:,2],5000))][counts>0].tolist()
    js=lambda name,obj:'globalThis.'+name+'='+json.dumps(obj,separators=(',',':'))+';\n'
    return js('RELAY_FIT',params),js('RELAY_TRIAL',reduced)
