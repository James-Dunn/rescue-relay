"""Stream public data to a reduced histogram. Run with --download for online rebuilding."""
from collections import Counter
from pathlib import Path
import argparse,csv,io,gzip,hashlib,json,urllib.request,bisect
ROOT=Path(__file__).resolve().parents[1]
SOURCE="https://raw.githubusercontent.com/gsbDBI/ExperimentData/97a11199ba559f01c7b3803a1493ffa08631732e/Charitable/RawData/charitable.csv"
RAW='43a8e25788875b6400e6f3cd8b287c1530f1201cae0bd5bf1b168097ed4e1948'
# Inclusive lower bounds for months, previous gifts, completed years, historical US dollars
BANDS=[[0,3,6,9,12,18,24,36],[0,2,3,5,9,16,31],[0,1,2,4,7,11],[0,21,31,41,61,86,121,201]]
def prepare(rows):
    bins=Counter()
    # Optional audit with exact prior peaks. Keep only the three aggregate
    # sums around each boundary, never the detailed history in the package.
    peaks=[Counter(),Counter()]
    totals=[Counter(),Counter()]
    missing=Counter()
    for r in rows:
        feature=[]
        for field,limits in zip(['mrm2','freq','years','hpa'],BANDS):
            if not r[field] or float(r[field])<0:
                missing[field]+=1
                # Use conservative recency and long tenure for missing data.
                feature.append(len(limits)-1 if field in ['mrm2','years'] else 0)
            else:
                feature.append(bisect.bisect_right(limits,float(r[field]))-1)
        arm=int(r['treatment'])+int(r['treat_ratio2'])+2*int(r['treat_ratio3'])
        cents=round(float(r['out_amountgive'])*100)
        assert 0<=arm<=3 and int(r['out_gavedum'])==int(cents>0)
        if arm<2:
            amt=round(100*float(r['hpa']))
            peaks[arm][amt]+=1
            totals[arm][amt]+=cents
        bins[(*feature,arm,cents)]+=1
    audit={}
    for arm,name in enumerate(['ordinary','match']):
        n=sum(peaks[arm].values())
        k=n//5
        descending=sorted(peaks[arm].elements(),reverse=True)
        audit[name]={}
        for policy,t in [('draw',k-round(.2*k)),('pure',k)]:
            cutoff=descending[t-1]
            parts=[[0,0] for i in range(3)]
            for x,count in peaks[arm].items():
                group=0 if x>cutoff else 1 if x==cutoff else 2
                parts[group][0]+=count
                parts[group][1]+=totals[arm][x]
            audit[name][policy]=dict(cutoff_cents=cutoff,groups=parts)
    (ROOT/'model/peak.json').write_text(json.dumps(audit,indent=2)+'\n')
    raw=''.join(','.join(map(str,(*k,bins[k])))+'\n' for k in sorted(bins)).encode()
    meta=dict(url=SOURCE,raw_sha256=RAW,lower_bounds=BANDS,attributes=['months','frequency','years','peak_band','offer','gift_cents','count'],
              rows=sum(bins.values()),histogram_rows=len(bins),missing=dict(missing),
              sha256=hashlib.sha256(raw).hexdigest())
    assert meta['rows']==50083
    (ROOT/'model/giving.csv.gz').write_bytes(gzip.compress(raw,mtime=0))
    (ROOT/'results/data.json').write_text(json.dumps(meta,indent=2)+'\n')
    print(meta['rows'],meta['histogram_rows'],missing)
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--download',action='store_true')
    args=ap.parse_args()
    if args.download:
        with urllib.request.urlopen(SOURCE,timeout=90) as r: blob=r.read()
        if hashlib.sha256(blob).hexdigest()!=RAW: raise ValueError("Source changed")
        prepare(csv.DictReader(io.StringIO(blob.decode('latin-1'))))
    else:
        with (ROOT/'.work/gifts.csv').open() as f:prepare(csv.DictReader(f))
