'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
require('../app/model.js');require('../app/trial.js');require('../app/core.js');
const R=globalThis.Relay,parity=require('../results/parity.json'),evaluation=require('../results/evaluation.json');
const sample=R.sample(),b=R.plan(sample);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
const gift=(l,v)=>l.settle(l.review(l.next(),v).id,'paid');
test('All 2,688 fitted values reproduce the Python regression',()=>{
 assert.equal(parity.length,2688);
 parity.forEach((v,i)=>close(R.score(R.decode(i)),v));
});
test('Replay matches 48 Python valuations plus primary capture, response and cap',()=>{
 for(const x of ['match','ordinary'])for(const q of [10,20,30,50]){
   const r=R.replay(x,q);
   for(const [k,v] of Object.entries(r.result)){
     close(evaluation[x].budgets[String(q/100)][k],v.usd1000);
     if(q===20){
       const s=evaluation[x].main[k];
       close(s.capped1000,v.capped1000);close(s.capture,v.capture);close(s.gift_rate,v.giftRate);
     }
   }
 }
});
test('Consent and contact cooldown are enforced even for high peaks',()=>{
 assert.deepEqual([b.n,b.blocked,b.cooling,b.priority,b.random],[1000,42,18,160,40]);
 for(const q of [10,20,30,50])for(const method of ['random','peak','relay','frequency','recency','rfm']){
   const x=R.plan(sample,q,method);
   assert.equal(new Set(x.ids).size,q*10);
   assert.ok(x.ids.every(i=>sample[i][4]&&sample[i][5]>=30));
   assert.deepEqual(x.ids,R.plan(sample,q,method).ids);
 }
});
test('New giving history changes the list before the draw',()=>{
 const input=R.sample();
 input[0]=[1,20,5,180,1,35];
 assert.equal(R.plan(input).states[0],'Priority');
 input[0][4]=0;
 assert.equal(R.plan(input).states[0],'No permission');
 input[0][4]=1;input[0][5]=29;
 assert.equal(R.plan(input).states[0],'Cooling down');
});
test('CSV refuses formulas, extra fields, missing consent and excessive payload',()=>{
 const clean=R.header+'\n'+sample.slice(0,40).join('\n');
 assert.deepEqual(R.parse(clean),sample.slice(0,40));
 for(const bad of [clean.replace('\n','\n='),clean+'1,2',clean.replace('permission','name'),clean.repeat(500)])
   assert.throws(()=>R.parse(bad));
 for(const row of [[0,0,0,5,1,44],[1,2,3,4,2,77],[1,2,3,4,0,-5]])assert.throws(()=>R.normalize(row));
});
test('No malformed gifts or policy controls',()=>{
 for(const v of ['1e2','1.988','1.2.3','NaN','-5','500.000',' 8','',false])assert.equal(R.readRM(v),null);
 assert.equal(R.readRM('30.04'),3004);
 assert.throws(()=>R.plan(sample,5));assert.throws(()=>R.plan(sample,20,'constructor'));
 assert.throws(()=>R.score([1,1,1,8]));assert.throws(()=>R.decode(2688));
 for(const n of [499,50001,1000.01,NaN])assert.throws(()=>R.ledger(b).review(b.ids[0],n));
});
test('Simulated checkout, replay, reversal, match and unrecovered fee',()=>{
 const l=R.ledger(b),slot=l.next(),r=gift(l,2000);
 assert.deepEqual([r.net,r.fee,r.match],[3840,160,2000]);
 assert.ok(l.settle(r.id,'paid').repeated);
 assert.throws(()=>l.review(slot,2000));
 assert.equal(l.summary().paid,1);
 assert.ok(l.reverse(r.id));assert.equal(l.reverse(r.id),false);
 assert.equal(l.summary().net,0);assert.equal(l.summary().lost,160);assert.equal(l.summary().left,10000);
 assert.throws(()=>l.review(slot,2000));
});
test('Withdrawal, decline and unrecognized slot cannot use a match',()=>{
 const l=R.ledger(b);const id=l.next();const p=l.review(id,500);
 l.withdraw(id);assert.throws(()=>l.settle(p.id,'paid'));assert.throws(()=>l.quote(99999,500));
 const q=l.review(l.next(),500);
 assert.ok(l.settle(q.id,'declined').declined);assert.throws(()=>l.settle(q.id,'paid'));
 assert.equal(l.summary().matched,0);
});
test('Expired and superseded quotes, transaction rate',()=>{
 let t=0;const l=R.ledger(b,10000,()=>t);const open=()=>l.review(l.next(),1000);
 const p=open();t=120000;assert.throws(()=>l.settle(p.id,'paid'));
 const q=open();open();assert.throws(()=>l.settle(q.id,'paid'));
 for(let i=0;i<8;i++)open();
 assert.throws(open);t+=60000;open();l.cancel();
});
test('1,000 simulated drives including small caps, withdrawals and reversals conserve every sen',()=>{
 for(let j=0;j<1000;j++){
   const cap=j*13;let time=0;const l=R.ledger(b,cap,()=>time);
   for(let i=0;i<16;i++){
     time+=61000;
     if((i+j)%13===0){l.withdraw(l.next());continue;}
     const x=gift(l,500+((i+1)*1011+j*43)%49501);
     assert.ok(x.match<=Math.min(2500,x.gift));
     if(i%4===0)l.reverse(x.id);
     const s=l.summary();
     assert.equal(s.left+s.matched,cap);assert.ok(s.left>=0);
     assert.equal(s.net,s.gross-s.fees+s.matched);
   }
 }
});
test('Pilot assigns each eligible person at most once, with equal quotas and an untouched arm',()=>{
 const p=R.pilot(sample,20);
 assert.equal(p.n,333);assert.equal(p.remainder,1);
 assert.deepEqual(p.arms.map(a=>a.invited.length),[66,66,0]);
 assert.equal(new Set(p.arms.flatMap(a=>a.ids)).size,999);
 for(const a of p.arms){
   assert.ok(a.ids.every(i=>i<1000));
   assert.ok(a.invited.every(i=>a.ids.includes(i)));
 }
 assert.notDeepEqual(p.arms,R.pilot(sample,20,772).arms);
 assert.throws(()=>R.pilot(sample.slice(0,20),20));
});
test('Pilot net includes costs and disallows a trial sponsor in the usual-care arm',()=>{
 const v=[[6500,2500,2700,1],[6000,2500,2000,0],[5500,0,0,0]];
 const o=R.pilotTotals(333,v);
 assert.equal(o[0].net-o[1].net,-200);assert.equal(o[0].net-o[2].net,800);
 v[2][1]=1;assert.throws(()=>R.pilotTotals(333,v));
});
