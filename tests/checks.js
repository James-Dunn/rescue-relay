'use strict';
const frame=document.querySelector('iframe'),out=document.querySelector('#result');
const report={checks:[],audits:[],issues:[]};
const note=(name,ok)=>{if(!ok)throw Error(name);report.checks.push(name);};
async function run(){
 const w=frame.contentWindow,d=w.document,R=w.Relay,$=s=>d.querySelector(s);
 const click=s=>{if(!$(s))throw Error(s);$(s).click();},act=n=>click('[data-act="'+n+'"]');
 const render=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 const change=async f=>{const e=new Promise(done=>w.addEventListener('hashchange',done,{once:true}));f();await e;await render();};
 const page=async n=>{if(w.location.hash!=='#'+n)await change(()=>click('nav a[href="#'+n+'"]'));};
 const input=(s,v)=>{$(s).value=v;$(s).dispatchEvent(new w.Event('input',{bubbles:true}));};
 const audit=async name=>{
   await render();
   const q=await w.axe.run(d,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},resultTypes:['violations','incomplete']});
   report.audits.push([name,q.passes.length,q.incomplete.map(x=>x.id)]);
   for(const v of q.violations)report.issues.push([name,v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary]);
 };
 await d.fonts.ready;
 note('sample',R&&$('main').innerText.includes('200 invites'));
 const rows=R.sample(), t=[],p=[],scoreRows=Array.from({length:2688},(_,i)=>R.decode(i));
 let check=0;
 for(let i=-20;i<120;i++){
   const start=performance.now();for(let j=0;j<500;j++)check+=R.score(scoreRows[(j+i+20)%2688]);
   const end=performance.now();if(i>=0)t.push((end-start)/500);
 }
 for(let i=-30;i<300;i++){
   const start=performance.now();const res=R.plan(rows,[10,20,30,50][(i+32)%4]);check+=res.ids[res.k-1];
   const end=performance.now();if(i>=0)p.push(end-start);
 }
 const duration=a=>{a.sort((a,b)=>a-b);return {n:a.length,p50:+a[a.length/2-1].toFixed(7),p95:+a[Math.ceil(a.length*.95)-1].toFixed(7),max:+a.at(-1).toFixed(7)};};
 report.ms={scoreBatchMean:duration(t),plan1060:duration(p),check:Math.round(check),agent:navigator.userAgent};
 const axe=d.createElement('script');
 await new Promise((resolve,reject)=>{axe.src='/axe.min.js';axe.onload=resolve;axe.onerror=()=>reject(Error('Install axe-core'));d.head.append(axe);});
 report.axe=w.axe.version;
 await audit('plan');
 await change(()=>click('a[href="#pilot"]'));await audit('pilot');
 note('displaced gifts',$('#pilotResult').textContent.includes('−RM2.00'));
 input('#x00','70');note('cost comparison',$('#pilotResult').textContent.includes('RM3.00'));
 act('shuffle');note('rehearsal reset',$('#pilotResult').textContent.includes('−RM2.00'));
 await page('plan');
 act('edit');await audit('editor');input('#field4','0');act('saveRow-0');note('withdrawn before scoring',$('.status').textContent.includes('No permission'));act('close');
 act('edit');act('import');act('restore');note('restore',$('main').innerText.includes('1,000'));
 act('pct-10');note('100 invites',$('main').innerText.includes('100 invites'));
 note('low quota warning',$('main').innerText.includes('Prior peak captured more'));
 act('terms');input('#budget','0');act('saveTerms');
 await change(()=>click('#comparePlan'));
 note('ordinary campaign replay',$('.conclusion h2').innerText==='+53.0%');
 await page('plan');act('terms');input('#budget','100');act('saveTerms');
 act('pct-20');await change(()=>click('#comparePlan'));await page('plan');act('queue');await audit('queue');act('close');
 await page('replay');await audit('evidence');
 note('matched trial',$('.conclusion h2').innerText==='+9.3%');act('size-10');note('loss',$('.conclusion h2').innerText.includes('-2.1%'));
 act('arm-ordinary');act('size-20');note('control',$('.conclusion h2').innerText==='+8.3%');
 click('#winsor');note('cap sensitivity',$('.measure.best').innerText.includes('1,662'));
 await page('gift');await audit('gift');act('amt-0');input('#custom','1e3');note('bad gift',$('#review').disabled);
 input('#custom','20');note('net amount',$('#quote').innerText.includes('38.40'));
 act('review');await audit('review');act('decline');note('decline',$('#dialog').innerText.includes('unchanged'));act('close');
 act('review');act('pay');await audit('receipt');note('paid',$('#dialog').innerText.includes('38.40'));
 await change(()=>act('log'));await audit('log');note('reconciled',$('main').innerText.includes('RM80 of RM100'));
 act('undo-RR-002');act('reverse-RR-002');note('sponsor restored',$('main').innerText.includes('RM100 of RM100'));
 await page('gift');act('optout');act('withdraw');act('close');await page('plan');note('lock',$('fieldset').disabled);
 await change(()=>click('a[href="#pilot"]'));
 note('withdrawal survives rehearsal',$('main').innerText.includes('61 excluded'));
 await page('plan');click('details summary');note('equity explanation',$('main').innerText.includes('47%'));
 report.widths=[320,375,390,720,768,800,960,1024,1280];
 for(const width of report.widths){
   frame.width=width;
   for(const name of ['plan','pilot','gift','replay','log']){
     if(name==='pilot')await change(()=>click('a[href="#pilot"]'));else await page(name);await render();const extra=d.documentElement.scrollWidth-d.documentElement.clientWidth;
     if(extra>1)report.issues.push([name,width,'overflow',extra]);
   }
 }
 report.status=report.issues.length?'REVIEW':'PASS';
}
window.addEventListener('load',()=>run().catch(e=>{report.error=String(e);report.status='FAIL';}).finally(()=>{out.innerText=JSON.stringify(report,null,2);document.title='Relay QA · '+report.status;}));
