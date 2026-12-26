"""Post-selection diagnostics. No re-fitting, new policy choices or test-based tuning."""
from learn import *

def policy_gap(d,a,b):
    # Fixed pooled quota, same invitation rate for both policies. For each
    # randomized arm, difference the normalized weighted means BEFORE taking
    # the variance, since both policies see the very same people and gifts.
    wa,wb=[allocate(score,d[:,0],.2,.2) for score in (a,b)]
    scale=1000*wa.mean()
    output={}
    for metric in ['donor','bonus50','combined']:
        pieces=[]
        for j in [0,1]:
            rows=d[:,1]==j
            amounts=d[rows,2]/100.
            bonus=j*np.minimum(50,amounts)
            y={'donor':amounts,'bonus50':bonus,'combined':amounts+bonus}[metric]
            u,v=[w[rows]/w[rows].mean() for w in (wa,wb)]
            ma,mb=u@y/len(y),v@y/len(y)
            influence=u*(y-ma)-v*(y-mb)
            pieces.append((ma-mb,np.var(influence,ddof=1)/len(y)))
        diff=float(scale*(pieces[1][0]-pieces[0][0]))
        half=float(1.96*scale*np.sqrt(pieces[0][1]+pieces[1][1]))
        output[metric]=dict(estimate=diff,ci=[diff-half,diff+half])
    return output

def exact_peak(d,parts,draw):
    n=len(d)
    k=n//5
    t=k-round(k*.2) if draw else k
    (a,x),(b,y),(c,z)=parts
    assert a+b+c==n and x+y+z==d[:,2].sum() and a<t<=a+b
    top=x+y*(t-a)/b
    return float(10*(top+(x+y+z-top)*(k-t)/(n-t))/k)

def stress(data,s,peaks):
    result={}
    rng=np.random.default_rng(553)
    for arm_id,name in [(1,'match'),(0,'ordinary')]:
        d=data[data[:,1]==arm_id]
        idx,_,cents=d.T
        n=len(idx); quota=n//5
        r,f,t,m=CELLS.T
        # Common manual rule. First look at people active within the past year,
        # break same-tier ties by prior peak, then frequency.
        manual=(r<4)*1000+m*10+f
        weight=allocate(s['relay'],idx,.2,.2)
        other=allocate(s['peak'],idx,.2,.2)
        cash=cents/100
        difference=(weight-other)*cash*1000/quota
        # Finite draws. Keep realized ties separate from the expectation in the main table.
        def draw(score):
            raw=score[idx]
            rank=np.lexsort((rng.random(n),-raw))
            top=quota-round(quota*.2)
            picks=np.r_[rank[:top],rng.choice(rank[top:],quota-top,replace=False)]
            return cash[picks].mean()*1000
        realized=np.array([draw(s['relay'])-draw(s['peak']) for _ in range(400)])
        # Within-peak test: keep the exact raw peak-band response distribution,
        # permute the other-feature association within each peak band.
        buckets=[np.where(m[idx]==j)[0] for j in range(8)]
        total=weight@cash
        null=[]
        for _ in range(999):
            null.append(sum(weight[b]@rng.permutation(cash[b]) for b in buckets))
        result[name]=dict(manual_usd1000=float(rate(d,manual)),unguarded_peak=float(rate(d,s['peak'],.2,0.)),
            peak_then_recent=float(rate(d,m*10-r,.2,.2)),
            exact_peak=exact_peak(d,peaks[name]['draw']['groups'],True),
            exact_peak_no_draw=exact_peak(d,peaks[name]['pure']['groups'],False),
            small_peak_share=float(np.mean(m[idx]<=2)),draw_delta_interval=np.quantile(realized,[.025,.975]).tolist(),
            share_draws_relay_loses=float(np.mean(realized<=0)),
            drop_biggest_contributor_delta=float(difference.sum()-difference.max()),
            peak_conditional_permutation_p=(1+sum(int(v>=total) for v in null))/1000,
            count_best_positive=int(np.sum((cash>0)&(weight>other))),
            count_rule_positive=int(np.sum((cash>0)&(weight<other))),
            overlap=float(np.minimum(weight,other).sum()/quota))
    result['relay_vs_peak_offer_policy']=policy_gap(data[data[:,1]<=1],s['relay'],s['peak'])
    return result
