import sys, unittest, json
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'model'))
from learn import load,tune,fixed,allocate,CELLS
from evaluate import artifacts,dollars,effect
from stress import policy_gap,exact_peak
from scripts.economics import projection,scenario

class Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.a=load((root/'model/giving.csv.gz').read_bytes(),json.loads((root/'results/data.json').read_text())['sha256'])
        cls.dev=cls.a[cls.a[:,1]>=2]
        cls.spec=tune(cls.dev)
        cls.m,cls.s=fixed(cls.dev,cls.spec)
    def test_split(self):
        self.assertEqual(len(self.a),50083)
        self.assertEqual(np.bincount(self.a[:,1]).tolist(),[16687,11133,11134,11129])
        self.assertEqual((self.a[:,2]>0).sum(),1034)
        self.assertTrue(np.all((self.a[:,0]>=0)&(self.a[:,0]<len(CELLS))))
    def test_selection(self):
        self.assertEqual(self.spec['model'],['direct','band',60])
        self.assertEqual(self.spec['rfm'],['rule',0,0,5])
        self.assertEqual(len(self.spec['trials']),69)
    def test_independent_export(self):
        m,t=artifacts(self.a,self.m)
        self.assertEqual(m,(root/'app/model.js').read_text())
        self.assertEqual(t,(root/'app/trial.js').read_text())
        changed=self.a.copy()
        changed[changed[:,1]<2,2]=0
        self.assertEqual(artifacts(changed,self.m)[0],m)
        self.assertNotEqual(artifacts(changed,self.m)[1],t)
    def test_weights(self):
        for q in [.1,.2,.3,.5]:
            for arm in [0,1]:
                x=self.a[self.a[:,1]==arm]
                for name,s in self.s.items():
                    w=allocate(s,x[:,0],q,.2)
                    self.assertAlmostEqual(float(w.sum()),int(q*len(x)))
                    self.assertTrue(np.all((w>=0)&(w<=1)))
                    if name=='random':self.assertLess(float(np.std(w)),1e-9)
    def test_known_loss(self):
        x=self.a[self.a[:,1]==1]
        def total(key,q):
            return dollars(x,allocate(self.s[key],x[:,0],q,.2))['usd1000']
        self.assertLess(total('relay',.1),total('peak',.1))
        self.assertGreater(total('relay',.2),total('peak',.2))
    def test_random_offer(self):
        r=effect(self.a[self.a[:,1]<2],self.s['relay'])
        self.assertLess(r['donor']['all']['ci'][0],0)
        self.assertGreater(r['donor']['all']['ci'][1],0)
        self.assertAlmostEqual(r['combined']['policy_minus_random']['estimate'],
            r['donor']['policy_minus_random']['estimate']+r['bonus50']['policy_minus_random']['estimate'])
    def test_costs(self):
        rows=projection()
        self.assertEqual(rows[0]['after_cost'],-49)
        self.assertLess(rows[2]['half_displaced'],0)
        self.assertGreater(rows[2]['after_cost'],0)
        self.assertAlmostEqual(scenario('one',1,2000,1,1)['care'],38.4)
        self.assertAlmostEqual(scenario('all',1,2500,1)['match'],100)
        self.assertEqual(rows,json.loads((root/'results/economics.json').read_text()))
    def test_common_policy(self):
        test=self.a[self.a[:,1]<2]
        r,p=self.s['relay'],self.s['peak']
        both=policy_gap(test,r,p)
        left,right=effect(test,r),effect(test,p)
        for k,stat in both.items():
            self.assertAlmostEqual(stat['estimate'],left[k]['policy_minus_random']['estimate']
                -right[k]['policy_minus_random']['estimate'])
            self.assertEqual(policy_gap(test,p,p)[k]['ci'],[0.,0.])
        self.assertLess(both['donor']['ci'][0],0)
        self.assertGreater(both['donor']['ci'][1],0)
    def test_exact_comparator(self):
        audit=json.loads((root/'model/peak.json').read_text())
        for j,name in enumerate(['ordinary','match']):
            d=self.a[self.a[:,1]==j]
            for draw in (False,True):
                parts=audit[name]['draw' if draw else 'pure']['groups']
                expected=exact_peak(d,parts,draw)
                fake=np.repeat([2,1,0],[x[0] for x in parts])
                w=allocate(np.arange(3),fake,.2,.2 if draw else 0)
                means=np.repeat([y/x for x,y in parts],[x for x,y in parts])
                self.assertAlmostEqual(float(w@means*10/w.sum()),expected)
