'use strict';
(()=>{
const R=globalThis.Relay,$=id=>document.getElementById(id),main=$('main'),dialog=$('dialog');
const icons={
 arrow:'M4 12h15m-6-6 6 6-6 6',up:'M6 18 18 6M6 6h12v12',
 spark:'m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6Z',
 bag:'M3 8h18v4H3zM5 12v9h14v-9M12 21V8c-7-1-8-6-4-6 4 0 4 6 4 6s0-6 4-6 3 5-4 6',
 person:'M14 20H2v-2a6 5 0 0 1 12 0zm-2-13a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4a4 4 0 0 1 0 7m1 3q5 0 5 6h-4',
 chart:'M4 19V5m0 14h16M8 14V9m5 5V4m5 10v-2',
 info:'M12 11v6m0-10v.3M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 heart:'M3 7C6 2 10 4 12 7c2-3 7-5 9 0 3 6-5 11-9 14C7 18 0 13 3 7Z',
 check:'m4 12 5 5L20 6',close:'m5 5 14 14M19 5 5 19',
 file:'M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6'
};
const icon=k=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="${icons[k]}"/></svg>`;
const go=icon('arrow'),num=x=>x.toLocaleString('en-US'),rm=x=>'RM'+(x/100).toLocaleString('en-MY',{minimumFractionDigits:x%100?2:0,maximumFractionDigits:2}),usd=x=>'US$'+num(Math.round(x)),percent=x=>(100*x).toFixed(1)+'%';
const btn=(code,label,cls='link',extra='')=>`<button type="button" class="${cls}" data-act="${code}" ${extra}>${label}</button>`;
const row=(a,b,c='')=>`<div class="row ${c}"><span>${a}</span><strong>${b}</strong></div>`;
const names={relay:'Relay model',peak:'Highest past gift',recency:'Most recent',frequency:'Most frequent',rfm:'Equal RFM',random:'Random draw'};
const explain={relay:'Ranks by expected gift using four details from giving history.',peak:'Prioritizes people whose largest previous gift was higher.',recency:'Prioritizes the most recent donors.',frequency:'Prioritizes people who gave most often.',rfm:'Weights recency, frequency and highest gift equally.',random:'Gives everyone eligible the same chance.'};
const picker=(id,map,key)=>`<select id="${id}">${Object.entries(map).map(([v,label])=>`<option value="${v}" ${key===v?'selected':''}>${label}</option>`).join('')}</select>`;
const switcher=(label,prefix,choices,active)=>`<div class="switch" role="group" aria-label="${label}">${choices.map(([v,desc])=>btn(prefix+v,desc,'',`aria-pressed="${active===v}"`)).join('')}</div>`;
const intro=(tag,title,copy)=>`<div class="intro"><div class="eyebrow">${tag}</div><h1>${title}</h1>${copy?`<p>${copy}</p>`:''}</div>`;
const art=`<img class="art" src="night.webp" alt="A puppy curled around a sleeping kitten beneath a starry blanket.">`;
const sub='Pandan Lane Rescue &nbsp; · &nbsp; Kuala Lumpur';
const number=id=>'R'+String(id+1).padStart(4,'0');
let route,rows=R.sample(),pct=20,policy='relay',cap=10000,batch=R.plan(rows),book=R.ledger(batch,cap);
let selected=2000,custom='',pending,highlight,anchor,arm='match',size=20,ceiling=false,sortKey='peak';
function modal(title,html,wide=false) {
  if(!dialog.open)anchor=document.activeElement;
  dialog.className=wide?'wide':'';
  dialog.innerHTML=btn('close',icon('close'),'x','aria-label="Close"')+`<h2 id="dtitle" tabindex="-1">${title}</h2>`+html+`<p class="error" id="err" role="alert"></p>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;$('dtitle').focus({preventScroll:true});
}
function dismiss() {
  book.cancel();pending=null;dialog.close();dialog.replaceChildren();
  if(anchor?.isConnected)anchor.focus({preventScroll:true});
}
dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
function download(name,body){
  const url=URL.createObjectURL(new Blob([body],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const protectedBatch=()=>book.list().length>0||book.summary().withdrawn>0;
function change(a=rows,p=pct,m=policy,c=cap,focus){
  if(protectedBatch()){render();return modal('This drive has activity',`<p>To protect settled gifts and withdrawals, this plan is locked. Export activity before starting over. Reset creates a fresh fictional audience.</p>${btn('log','See activity','primary') }`);}
  const next=R.plan(a,p,m);
  if(!next.k)throw Error('At least one eligible invitation is needed. Increase capacity or check the audience.');
  dismiss();rows=a;pct=p;size=p;policy=m;cap=c;batch=next;book=R.ledger(next,cap);highlight=undefined;
  render();if(focus)document.querySelector(focus)?.focus({preventScroll:true});
}
const quotas=[10,20,30,50];
const pilotLink='<a class="trail" href="#pilot"><span class="sign">'+icon('person')+'</span><div><b>Would these supporters have given anyway?</b><span>Design a three-group local test and account for displaced gifts.</span></div><span class="lift"><small>Open pilot planner</small></span>'+go+'</a>';
function plan(){
  const b=batch, lock=protectedBatch();
  const ref=R.replay(cap?'match':'ordinary',pct).result;
  const base=policy==='relay'?'peak':policy;
  const lift=ref.relay.usd1000/ref[base].usd1000-1;
  const warn=lift<0 && policy==='relay';
  const heading=lock?'This drive is active.':'Make every <em>invite count.</em>';
  return `<div class="lead">${intro(sub,heading,'Choose who gets an invitation to a sponsor-backed night of care.') }${btn('help',icon('info')+' How it works')}</div>
  <div class="cols">
   <section class="panel configure"><div class="between"><h2>Plan the appeal</h2>${btn('edit','Edit audience '+icon('up'))}</div>
   <div class="stats"><div><b>${num(b.n)}</b>${lock?'At launch':'Eligible'}</div><div><b>${b.blocked}</b>No consent</div><div><b>${b.cooling}</b>Cooldown</div></div>
   <fieldset ${lock?'disabled':''}><legend>Invitation budget <span>${pct}% of eligible</span></legend>
   ${switcher('Invitations','pct-',quotas.map(x=>[x,num(Math.floor(b.n*x/100))]),pct)}
   <div class="selection"><label for="strategy">Selection method</label>${picker('strategy',names,policy)}</div></fieldset>
   <p class="hint ${warn?'warn':''}" role="status">${lock?'The list locks after the first gift or withdrawal.':warn?'Prior peak captured more at this limit in the US trial. Compare before using.':explain[policy]}</p>
   <div class="bar" aria-hidden="true"><progress value="${b.priority}" max="${b.k}"></progress></div>
   <div class="legend"><span>${num(b.priority)} priority</span><span>${num(b.random)} open draw</span></div>
   <div class="actions">${btn('queue','Review '+num(b.k)+' invites '+go,'primary') }${btn('terms','Match terms','secondary')}</div>
   </section>
   <aside class="appeal">${art}<div class="copy"><div class="eyebrow">Donor preview</div>
   <h2>The midnight fund</h2>
   <p>Help cover food, bedding and overnight care for rescue cats and dogs.</p>
   <div class="offer">${icon('bag')}<span>${cap?'Kopi House matches up to RM25 per gift. <b>'+rm(book.summary().left)+' left.</b>':'Matching is turned off for this drive.'}</span></div>
   ${btn('gift','Try the gift page '+go,'light')}</div></aside>
  </div>
  <a class="trail" href="#replay" id="comparePlan"><span class="sign">${icon('chart')}</span><div><b>Does the model pick better invitations?</b><span>${cap?'Past 1:1 offers':'Past ordinary letters'} · US donor dollars per 1,000 invitations</span></div><span class="lift ${lift<0?'warn':''}">${lift>0?'+':''}${percent(lift)} <small>vs ${names[base].toLowerCase()}</small></span>${go}</a>${pilotLink}
  <details><summary>Who could this plan overlook?</summary><p>${representation()}</p>
  <p>In our 20% replay of US matched letters, supporters whose previous maximum was US$40 or less received 18% of the slots. They made up 47% of the study group. A draw helps, but past gift size still shapes access. The normal giving channel should stay open to all.</p>
  <p>For illustration, RM25 maps to the US$50 band. This is an unvalidated local scale. Review it with a partner before use. Choose Random draw for equal opportunity.</p></details>`;
}
function representation(){
  if(protectedBatch())return 'The drive is locked. Remove anyone who opts out and review participation before repeating it.';
  const subject=r=>r[4]&&r[5]>=30,small=r=>r[3]<=20;
  const share=rows.filter(r=>subject(r)&&small(r)).length/batch.n;
  const selected=batch.ids.filter(i=>small(rows[i])).length/batch.k;
  const peak=new Set(R.plan(rows,pct,'peak').ids);
  const swapped=batch.ids.filter(i=>!peak.has(i)).length;
  return 'In this fictional audience, '+percent(share)+' of eligible supporters have a past peak up to RM20. They receive '+percent(selected)+' of invitations. Switching to the highest past gift rule would change '+num(swapped)+' of '+num(batch.k)+' spots on this list.';
}
function help(){
  modal('How Relay works',`<ol><li><b>Choose a limit.</b> A small rescue can review only so many updates. Everyone can still give through its ordinary channel.</li><li><b>Protect supporters.</b> Only opted-in past donors who haven’t been contacted in 30 days are eligible. One in five spots goes to an open draw.</li><li><b>Try the appeal.</b> Open an invitation and simulate a gift. The café matches the first RM25 of each settled gift until its pledge runs out.</li></ol>
  <p>The sample is fictional. The model learned from US charity mail. Its Malaysian performance is unknown.</p>${btn('replay','Explore the evidence '+go,'primary')}`);
}
function queue(){
 const eligible=batch.ids.filter(id=>book.available(id));
 modal('Invitation list',`<p>${num(eligible.length)} unused of ${num(batch.k)} invitations. Each row represents a fictional past supporter. No messages are sent.</p>
 <div class="tableWrap"><table><caption>First eight available</caption><thead><tr><th>Row</th><th>Reason</th><th>Preview</th></tr></thead><tbody>
 ${eligible.slice(0,8).map(id=>`<tr><td>${number(id)}</td><td>${batch.states[id]}</td><td>${btn('open-'+id,'Open '+go,'link',`aria-label="Open invite ${number(id)}"`)}</td></tr>`).join('')}
 </tbody></table></div><div class="actions">${btn('exportList',icon('file')+' Export queue','secondary') }${btn('edit','Inspect a row')}</div>
 <p class="hint">Export contains unused row numbers and selection reasons only. The reproducible draw is fixed for this demo.</p>`,true);
}
function terms(){
 modal('Sponsor agreement',`<p>Fictional partner Kopi House offers RM1 per RM1 donated, up to RM25 on the first settled gift per invite. A limited balance may reduce the match.</p>
 <label for="budget">Total pledge in RM</label><input id="budget" inputmode="decimal" value="${cap/100}" maxlength="7">
 <p class="hint">Use RM0 to RM5,000. Only a simulated payment releases a match. Reversals return it. The shelter bears the processing fee.</p>
 ${btn('saveTerms','Apply pledge','primary')}`);
}
const labels=['Months since gift','Prior gifts','Years since first gift','Peak gift (RM)','Permission','Days since contact'];
function editor(id=0){
 const profile=rows[id];
 modal('Edit audience',`<p>Try a fictional row. Changes rerun the selection on this device. No names, contact details or personal data.</p>
 <div class="picker"><label for="index">Row number</label><input id="index" type="number" min="1" max="${rows.length}" value="${id+1}">${btn('lookup','Inspect','secondary')}</div>
 <div class="status">${number(id)} · ${batch.states[id]} · ${num(rows.length)} rows total</div>
 <div class="grid">${profile.map((v,j)=>`<label>${labels[j]}${j===4?picker('field4',{0:'No',1:'Yes'},String(v)):`<input id="field${j}" inputmode="numeric" value="${v}" maxlength="4">`}</label>`).join('')}</div>
 <p class="hint">A fresh example uses a 30-day minimum between campaign updates. A row without permission is excluded before scoring.</p>
 <div class="actions">${btn('saveRow-'+id,'Apply & check','primary')}${btn('import','Use a CSV template','secondary')}</div>`,true);
}
function importForm(){
 modal('Local batch test',`<p>Use the template with 10–5,000 fictional rows. Never enter personal information. Every import replaces the sample. No uploads or saved browser storage.</p>
 <p>${btn('template',icon('file')+' Download example CSV')}</p>
 <p class="hint">Whole numbers only. Months 0–240, gifts 1–300, years 0–40, peak RM1–5,000, permission 0 or 1, days 0–9,999.</p>
 <label for="csv">Select a fictional CSV</label><input type="file" id="csv" accept=".csv,text/csv">
 <div class="actions">${btn('load','Replace sample','primary')}${btn('restore','Restore sample','secondary')}</div>`);
}
function evidence(){
 const {result:d,n,k}=R.replay(arm,size),metric=ceiling?'capped1000':'usd1000';
 const value=m=>d[m][metric],a=value('relay'),b=value(sortKey),delta=a/b-1,max=Math.max(...Object.keys(names).map(value))*1.04;
 const tested=size===20&&sortKey==='peak'&&!ceiling;
 return `${intro('Historical replay &nbsp; · &nbsp; US charitable giving','Follow the <em>donations.</em>','Choose an offer and an invitation budget. Relay ranks past supporters before counting what they actually gave.')}
 <section class="panel controls"><div><b>Held-out offer</b>${switcher('Held-out offer','arm-',[['match','1:1 match'],['ordinary','No match']],arm)}</div>
 <div><b>Invitation budget</b>${switcher('Invitation budget','size-',quotas.map(q=>[q,q+'%']),size)}</div>
 <div><label for="compare">Compare against</label>${picker('compare',Object.fromEntries(Object.entries(names).slice(1)),sortKey)}</div></section>
 <div class="cols evidence"><section class="panel"><div class="between"><h2>Gift revenue</h2><span class="tag">US dollars</span></div>
 <p class="hint">Per 1,000 invitations · ${num(k)} of ${num(n)} selected</p>
 ${['relay',sortKey,...Object.keys(names).filter(x=>x!=='relay'&&x!==sortKey)].map((m,i)=>`<div class="measure ${i===0?'best':''}"><span>${names[m]}</span><progress max="${max}" value="${value(m)}" aria-label="${names[m]} donor dollars per thousand"></progress><b>${usd(value(m))}</b></div>`).join('')}
 <label class="check"><input id="winsor" type="checkbox" ${ceiling?'checked':''}> Limit each historical gift to US$50 for this test</label>
 <p class="hint">Before fees and sponsor money. RFM combines recency, frequency and prior peak equally.</p></section>
 <aside class="panel conclusion" aria-live="polite"><div class="eyebrow">Relay vs ${names[sortKey]}</div>
 <h2>${delta>0?'+':''}${percent(delta)}</h2>
 <p>${usd(Math.abs(a-b))} ${delta>0?'more':'less'} per 1,000 invitations. ${delta<0?'The simpler rule wins here.':'The replay favors Relay here.'}</p>
 <hr>${row('Gifts captured',percent(d.relay.capture))}${row('Response among selected',percent(d.relay.giftRate))}
 <p class="hint">${tested?'Paired 95% bootstrap range for the advantage per 1,000 invitations is '+(arm==='match'?'US$32 to US$492.':'US$79 to US$335.'):'An exploratory comparison. The primary test used 20%, full gifts and highest past gift.'}</p>
 ${btn('meaning','What is the catch? '+go,'light')}</aside></div>
 <details><summary>How were the groups and the model chosen?</summary><p>Karlan and List randomized US letters to 50,083 previous donors. Relay trained on 22,263 two- and three-for-one letters. All 11,133 one-for-one letters and 16,687 ordinary letters were held back. Everyone was contacted.</p><p>Regularized regression learns an expected gift from four coarsened giving-history fields. Coefficients and aggregated trial totals are stored separately. A fifth of invites goes to an open draw. This replay averages over lotteries and tied ranks. Highest prior gift won among 21 simple weighting rules on development folds.</p></details>
 <details><summary>What if staff know exact gift amounts?</summary><p>All rules above use bands. At the 20% budget with one-for-one matching, giving the simple rule exact peaks increases it from US$2,823 to US$2,872 per 1,000 invitations. Relay still captures 7.4% more historical money. Using peak bands with recency to break ties gets US$2,883. These were extra checks after the main test.</p></details>
 <details><summary>Can we claim more donations?</summary><p>No. Better selection counts existing gifts within a quota. The randomized one-for-one offer changed donor revenue by an estimated US$123 per 1,000 historical letters overall. The approximate 95% interval runs from −US$90 to +US$337. Neither effect establishes what a Malaysian digital drive would raise.</p><p>If one in five letters offered a match and everyone else received an ordinary letter, using Relay instead of prior peak to allocate matches suggests US$21 more donor money per 1,000 eligible people. The approximate 95% range is −US$29 to +US$71. A loss remains plausible.</p></details>${pilotLink}`;
}
function meaning(){
 modal('Selection and lift',`<p>Every past supporter in the study received an appeal. The replay asks which invitations captured the most gifts under a fixed limit. It cannot say who would have donated without an invitation.</p><p><b>Try 10% with a 1:1 match.</b> Highest past gift beats Relay. A rare large gift can change the result.</p><p>Real use needs a local randomized comparison against the strongest simple rule, a public match and normal outreach. Count all gifts after costs, including displaced gifts and opt-outs.</p>${btn('stress','Show that loss '+go,'primary')}`);
}
const split=q=>row('Your gift',rm(q.gift))+row('Sponsor match','+ '+rm(q.match),'positive')+row('Estimated fee','− '+rm(q.fee))+row('To shared care',rm(q.net),'total');
const slot=()=>book.available(highlight)?highlight:book.next();
function gift(){
 const s=book.summary(),id=slot();
 return `<div class="cols gift">
 <section>${intro(sub,'Give them a <em>safe night.</em>','Help keep the kitchen stocked and the bedding clean for cats and dogs at Pandan Lane Rescue.')}
 ${art}<div class="between"><h2>The midnight fund</h2><b>${rm(s.net)} net</b></div>
 <p class="hint">Gifts support shared care at this shelter. The sponsor sees campaign totals only.</p></section>
 <aside class="panel pay"><div class="eyebrow">Simulated invitation ${id===undefined?'closed':number(id)}</div><h2>Make a gift</h2>
 <div class="offer">${icon('bag')}<span>${s.left?'Kopi House matches ringgit for ringgit, up to RM25 per gift. <b>'+rm(s.left)+' remains.</b>':'No matching funds remain. Only your gift will count.'}</span></div>
 ${id!==undefined?`<b>Choose a gift in MYR</b>${switcher('Choose a gift','amt-',[[1000,'RM10'],[2000,'RM20'],[5000,'RM50'],[0,'Other']],selected)}
 ${selected?'':`<label for="custom">Amount in RM</label><input id="custom" inputmode="decimal" maxlength="7" placeholder="5 to 500">`}
 <div id="quote" aria-live="polite"></div>${btn('review',icon('heart')+' Review gift '+go,'primary full','id="review"')}
 <p class="hint center">Simulation only. No payment or card details.</p><div class="center">${btn('optout','Opt out of this invitation')}</div>`:'<p>No unused invitations are left.</p>'+btn('log','Review activity','primary')}
 </aside></div>`;
}
const amount=()=>selected||R.readRM(custom);
function refresh(){
 if(!$('quote'))return;
 try{$('quote').innerHTML=split(book.quote(slot(),amount()));$('review').disabled=false;}
 catch(e){$('quote').textContent=e.message;$('review').disabled=true;}
}
function review(){
 pending=book.review(slot(),amount());
 modal('Review your gift',`<p>Demo for Pandan Lane Rescue · ${number(pending.slot)}</p>${split(pending)}
 <p class="hint">A simulated domestic card fee of 3% plus RM1 applies. The quote expires in two minutes. Only a settled gift uses sponsor funds.</p>
 ${btn('pay','Simulate '+rm(pending.gift)+' gift','primary full')}<div class="between">${btn('close','Edit gift') }${btn('decline','Test decline')}</div>`);
}
function receipt(item){
 modal(item.reversed?'Gift reversed':'A little more light.',`<div class="eyebrow">Demo receipt · ${item.id}</div>${art}${split(item)}
 <p>${item.reversed?'The match returned to the sponsor.':'Thank you for trying the midnight fund.'} No money moved.</p><div class="actions">${btn('log','See activity '+go,'primary') }${btn('close','Done','secondary')}</div>`);
}
function log(){
 const s=book.summary();
 return `${intro('Campaign activity &nbsp; · &nbsp; Simulation','Follow every <em>ringgit.</em>','Only events in this tab are included. Refresh to clear the ledger.')}
 <div class="cols"><section class="panel"><div class="between"><h2>Gift history</h2>${btn('csv',icon('file')+' Export CSV')}</div>
 ${book.list().reverse().map(x=>`<article><div><b>${x.id} · ${x.reversed?'Reversed':rm(x.net)+' net'}</b><p class="hint">${rm(x.gift)} gift + ${rm(x.match)} match − ${rm(x.fee)} fee</p></div><div class="actions">${btn('receipt-'+x.id,'Receipt')}${!x.reversed?btn('undo-'+x.id,'Reverse'):''}</div></article>`).join('')||'<p>No activity yet. Try your first simulated invitation.</p>'}
 ${btn('gift','Try another invitation '+go,'secondary')}</section>
 <aside class="panel"><h2>Care balance</h2>${row('Settled gifts',rm(s.gross))}${row('Match released','+ '+rm(s.matched),'positive') }${row('Active fees','− '+rm(s.fees))}${row('To shared care',rm(s.net),'total')}
 <div class="offer">${icon('bag')}<b>${rm(s.left)} of ${rm(cap)} left to match</b></div>
 ${row('Unused invitations',num(s.available))}${row('Opt-outs',num(s.withdrawn))}${row('Fees lost to reversals',rm(s.lost))}
 <p class="hint">The operator covers unrecovered fees separately. Simulated receipts have no tax value.</p></aside></div>`;
}
const pages={plan,replay:evidence,gift,log,pilot:()=>PilotView.show(rows,pct)};
function render(focus){
 route=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'plan';
 document.querySelectorAll('nav a').forEach(a=>{
   if(a.hash==='#'+route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 main.innerHTML=pages[route]();refresh();PilotView.recalc();
 if(!selected&&$('custom'))$('custom').value=custom;
 document.title=main.querySelector('h1').textContent+' · Rescue Relay';
 if(focus)document.querySelector(focus)?.focus({preventScroll:true});
}
function jump(where){
 dismiss();
 if(route===where){render('#main');scrollTo(0,0);}else location.hash=where;
}
function failure(e){
 if(dialog.open&&$('err'))$('err').textContent=e.message;
 else {modal('Please check the plan','');$('err').textContent=e.message;}
}
function action(code) {
 if(code==='pilotExport')return download('relay-pilot.csv',PilotView.csv());
 if(code==='shuffle'){PilotView.shuffle();return render('[data-act="shuffle"]');}
 if(code==='close')return dismiss();
 if(code==='reset')return modal('Reset this demo?',`<p>Erase the simulated drive, local rows, withdrawals and receipts. Return to the original sample.</p>${btn('clear','Reset all examples','primary')}`);
 if(code==='clear'){history.replaceState(null,'','#plan');location.reload();return;}
 if(code==='gift'||code==='log'||code==='replay')return jump(code);
 if(code==='terms')return terms();
 if(code==='saveTerms'){
   const c=R.readRM($('budget').value);
   if(c===null||c>500000)throw Error('Use RM0–5,000 with at most two decimals.');
   return change(rows,pct,policy,c);
 }
 if(code==='queue')return queue();
 if(code==='help')return help();
 if(code==='meaning')return meaning();
 if(code==='stress'){arm='match';size=10;ceiling=false;sortKey='peak';return jump('replay');}
 if(code==='edit')return editor();
 if(code==='import')return importForm();
 if(code==='restore')return change(R.sample());
 if(code==='template')return download('relay-template.csv',[R.header,...R.sample().slice(0,40).map(r=>r.join(','))].join('\r\n'));
 if(code==='load'){
   const file=$('csv').files[0],el=$('csv');
   if(!file||file.size>140000)throw Error('Select a CSV no larger than 140 KB.');
   file.text().then(s=>{if(el.isConnected&&file===el.files[0])change(R.parse(s));}).catch(failure);return;
 }
 if(code==='lookup'){
   const id=Number($('index').value)-1;
   if(!Number.isInteger(id)||!rows[id])throw Error('Choose an existing row number.');
   return editor(id);
 }
 if(code==='exportList')return download('relay-unused.csv',['row,source',...batch.ids.filter(i=>book.available(i)).map(i=>number(i)+','+batch.states[i])].join('\r\n'));
 if(code==='csv')return download('relay-activity.csv',['demo_receipt,gift_sen,match_sen,fee_sen,active_net_sen,reversed',...book.list().map(x=>[x.id,x.gift,x.match,x.fee,x.reversed?0:x.net,+x.reversed].join(','))].join('\r\n'));
 if(code.startsWith('saveRow-')){
   const id=+code.slice(8);
   const r=labels.map((_,j)=>{
     const v=$('field'+j).value;
     if(!/^\d{1,4}$/.test(v))throw Error('Use unsigned whole numbers only.');
     return Number(v);
   });
   R.normalize(r);
   if(protectedBatch())return change();
   const next=rows.slice();next[id]=r;change(next);return editor(id);
 }
 if(code.startsWith('open-')){highlight=Number(code.slice(5));selected=2000;return jump('gift');}
 const [type,v]=code.split('-'),focus='[data-act="'+code+'"]';
 if(type==='pct')return change(rows,+v,policy,cap,focus);
 if(type==='size'){size=+v;return render(focus);}
 if(type==='arm'){arm=v;return render(focus);}
 if(type==='amt'){selected=+v;custom='';return render(selected?focus:'#custom');}
 if(code==='review')return review();
 if(code==='optout')return modal('Stop this invitation?',`<p>Remove this example supporter from the queue for the rest of the drive. This action is local to the simulation.</p>${btn('withdraw','Confirm opt-out','primary')}`);
 if(code==='withdraw'){
   const id=slot();book.withdraw(id);rows[id][4]=0;batch.states[id]='Withdrawn';highlight=undefined;render();return modal('Invitation removed','<p>The supporter has been excluded. No message was sent.</p>'+btn('log','See activity','primary'));
 }
 if(code==='pay'||code==='decline'){
   const done=book.settle(pending.id,code==='pay'?'paid':'declined');
   pending=null;
   if(done.declined)return modal('Gift declined','<p>The fund and the matching balance are unchanged.</p>'+btn('close','Try again','primary'));
   highlight=undefined;selected=2000;custom='';render();
   return receipt(done);
 }
 if(type==='receipt')return receipt(book.list().find(x=>x.id===code.slice(8)));
 if(type==='undo'){
   const id=code.slice(5);
   return modal('Reverse '+id+'?',`<p>This removes the gift, returns the match and records the fee as an operator loss. The invitation cannot be reused.</p>${btn('reverse-'+id,'Confirm reversal','primary')}`);
 }
 if(type==='reverse'){book.reverse(code.slice(8));dismiss();return render('#main');}
}
document.addEventListener('click',e=>{
 if(e.target.closest('#comparePlan')){arm=cap?'match':'ordinary';size=pct;sortKey=policy==='relay'?'peak':policy;ceiling=false;}
 const b=e.target.closest('button[data-act]');
 if(b&&!b.disabled){try{action(b.dataset.act);}catch(err){failure(err);}}
});
document.addEventListener('input',e=>{if(e.target.classList.contains('metric'))PilotView.recalc();if(e.target.id==='custom'){custom=e.target.value;refresh();}});
document.addEventListener('change',e=>{
 const el=e.target;
 try{
   if(el.id==='strategy')change(rows,pct,el.value,cap,'#strategy');
   if(el.id==='compare'){sortKey=el.value;render('#compare');}
   if(el.id==='winsor'){ceiling=el.checked;render('#winsor');}
 }catch(err){failure(err);}
});
addEventListener('hashchange',()=>{
 if(dialog.open)dismiss();
 if(location.hash!=='#main'){render('#main');scrollTo(0,0);}else main.focus();
});
render();
})();
