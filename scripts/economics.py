"""Exact scenario model for 1,000 eligible active supporters, 200 invitations."""
import json
from math import comb
# name, gift probability among invited supporters, gift in sen, sponsor availability
SCENARIOS=[('No gifts',0,1000,0),('Slow',.005,1000,0),('Planning',.015,2000,.25),('Strong',.03,2500,.50)]
def scenario(name,p,gift,sponsor,invites=200):
    assert 0<=p<=1 and 0<=sponsor<=1 and 500<=gift<=50000 and 0<invites<=1000
    fixed=25+20+invites*.02 # fallback infrastructure, staff, review or delivery
    per_fee=100+(3*gift+50)//100
    match=loss=closed=0
    for n in range(invites+1):
        w=comb(invites,n)*(p**n)*(1-p)**(invites-n)
        cap=min(n*min(gift,2500),10000)
        match+=w*sponsor*cap/100
        if cap==10000:closed+=w*sponsor
        for extra,branch in [(0,1-sponsor),(cap,sponsor)]:
            net=(n*(gift-per_fee-.05*gift)+extra)/100-fixed
            if net<0:loss+=w*branch
    gross=invites*p*gift/100
    fees=invites*p*per_fee/100
    reserve=.05*gross
    care=gross-fees+match
    net=care-reserve-fixed
    return dict(case=name,mau=1000,invites=invites,gift_probability=p,rm_gift=gift/100,expected_count=invites*p,
        sponsor_probability=sponsor,donors=gross,match=match,fees=fees,care=care,operating=fixed,
        reserve=reserve,after_cost=net,no_sponsor=net-match,half_displaced=net-.5*(gross-fees),
        risk_of_loss=loss,sponsor_exhausted=closed,zero_gifts=(1-p)**invites)

def projection():
    return [{k:round(v,6) if isinstance(v,float) else v for k,v in scenario(*x).items()} for x in SCENARIOS]
if __name__=='__main__':
    from pathlib import Path
    (Path(__file__).resolve().parents[1]/'results/economics.json').write_text(json.dumps(projection(),indent=2)+'\n')
    for x in projection():print(x)
