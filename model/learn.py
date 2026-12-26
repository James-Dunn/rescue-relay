"""Tabular value ranking with separate response and positive-gift models. Only NumPy."""
import numpy as np
from itertools import product
import gzip,hashlib,io,json
BANDS=[[0,3,6,9,12,18,24,36],[0,2,3,5,9,16,31],[0,1,2,4,7,11],[0,21,31,41,61,86,121,201]]
SHAPE=tuple(map(len,BANDS))
CELLS=np.array(list(product(*(range(i) for i in SHAPE))))
def load(packed,digest):
    raw=gzip.decompress(packed)
    assert hashlib.sha256(raw).hexdigest()==digest
    x=np.loadtxt(io.BytesIO(raw),dtype=int,delimiter=',')
    assert np.all(x[:,6]>0) and x[:,6].sum()==50083
    c=np.ravel_multi_index(x[:,:4].T,SHAPE)
    return np.repeat(np.c_[c,x[:,4:6]],x[:,6],axis=0)

def basis(mode):
    r,f,t,m=CELLS.T
    # Tools in the browser work with these same coarse buckets.
    r=np.log1p(np.take([1,4,7,10,14,20,29,43],r))
    f=np.log(np.take([1,2,3.5,6.5,12,22,43],f))
    t=np.log1p(np.take([0,1,2.5,5,8.5,15],t))
    m=np.log(np.take([15,25,35,50,75,100,150,250],m))
    z=[(v-v.mean())/v.std() for v in [r,f,t,m]]
    cols=[np.ones(len(r))]+z
    if mode!='linear':
        cols+=[v**2 for v in z]
        cols+=[u*v for i,u in enumerate(z) for v in z[i+1:]]
    if mode=='band':
        cols+=[(v==i)*1.0 for v,n in zip(CELLS.T,SHAPE) for i in range(n)]
    return np.array(cols).T

def glm(x,n,total,penalty,logistic):
    # Newton steps with backtracking on aggregated sufficient statistics.
    beta=np.zeros(x.shape[1])
    mu=total.sum()/n.sum()
    beta[0]=np.log(mu/(1-mu) if logistic else mu)
    reg=np.full(len(beta),float(penalty));reg[0]=0
    def loss(b):
        eta=x@b
        h=np.logaddexp(0,eta) if logistic else np.exp(eta)
        return n@h-total@eta+0.5*np.dot(reg,b*b)
    for _ in range(50):
        eta=x@beta
        y=1/(1+np.exp(-eta)) if logistic else np.exp(eta)
        h=n*y*(1-y) if logistic else n*y
        delta=np.linalg.solve((x.T*h)@x+np.diag(reg),x.T@(n*y-total)+reg*beta)
        step=1.
        while loss(beta-step*delta)>loss(beta)+1e-9 and step>0.0001:step*=.5
        beta-=step*delta
        if np.max(abs(step*delta))<1e-8:break
    return beta

def fit(data,mode,penalty):
    ids,_,y=data.T
    def bc(w):return np.bincount(ids,weights=w,minlength=len(CELLS))
    n=bc(None);g=bc(y>0);amount=bc(y/5000.) # currency unit is USD 50
    x=basis(mode)
    b=glm(x,n,g,penalty,True)
    c=glm(x,g,amount,penalty,False)
    a=glm(x,n,amount,penalty,False)
    p=1/(1+np.exp(-x@b))
    size=np.exp(x@c)*50
    direct=np.exp(x@a)*50
    assert np.all(np.isfinite(direct)) and np.all((p>0)&(p<1))
    return dict(p=p,size=size,direct=direct,two=p*size,blend=(p*size+direct)/2,
                coefficients=[b,c,a],support=n)

def ranks(data):
    # Frozen mid-percentiles learned on the training supporters only.
    result=[]
    for j in [0,1,3]:
        h=np.bincount(CELLS[data[:,0],j],minlength=SHAPE[j])
        z=((h.cumsum()-h*.5)/h.sum())[CELLS[:,j]]
        result.append(1-z if j==0 else z)
    return np.stack(result)

def allocate(score,ids,pct=.20,explore=0.):
    # Fractional inclusion probabilities integrate over all lotteries and ties.
    k=int(len(ids)*pct); top=k-int(round(k*explore))
    if k<1:return np.zeros(len(ids))
    s=np.round(score[ids],10)
    cut=np.partition(s,len(s)-top)[len(s)-top]
    best=(s>cut).astype(float)
    tie=s==cut; best[tie]=(top-best.sum())/tie.sum()
    return best+(1-best)*(k-top)/(len(ids)-top)
def rate(data,score,pct=.2,explore=.2):
    w=allocate(score,data[:,0],pct,explore)
    return (w@data[:,2])*10/w.sum()

def tune(dev):
    folds=np.random.default_rng(104).permutation(len(dev))%5
    scores={}
    for i in range(5):
        tr,va=dev[folds!=i],dev[folds==i]
        base=ranks(tr)
        def add(key,score):scores.setdefault(key,[]).append(float(rate(va,score)))
        for r in range(6):
            for f in range(6-r):
                weights=(r,f,5-r-f)
                add(('rule',*weights),np.array(weights)@base)
        for mode in ['linear','curve','band']:
            for penalty in [3,15,60,240]:
                est=fit(tr,mode,penalty)
                for key in ['two','direct','blend','p']:
                    add((key,mode,penalty),est[key])
    trials=sorted([dict(spec=list(k),folds=v,mean=float(np.mean(v))) for k,v in scores.items()],key=lambda r:-r['mean'])
    best=lambda keys:next(row for row in trials if row['spec'][0] in keys)['spec']
    return dict(trials=trials,model=best(['direct','two','blend']),response=best(['p']),rfm=best(['rule']))

def fixed(dev,spec):
    key,mode,reg=spec['model']
    est=fit(dev,mode,reg)
    r,f,m=ranks(dev)
    s=dict(relay=est[key],random=r*0,recency=r,frequency=f,peak=m,rfm=r+f+m,
           tuned=np.array(spec['rfm'][1:])@ranks(dev),
           response=fit(dev,*spec['response'][1:])['p'])
    return est,s
