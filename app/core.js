'use strict';
globalThis.Relay = (()=>{
  const fit=globalThis.RELAY_FIT;
  const valid=(ok,msg)=>{if(!ok)throw Error(msg);};
  const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
  const count=2688;
  valid(fit?.version===1 && fit.shape.join()==='8,7,6,8' && fit.beta.length===44 &&
    fit.beta.every(Number.isFinite),'Incomplete model.');
  function decode(id) {
    valid(int(id,0,count-1),'Unknown profile.');
    return [Math.floor(id/336),Math.floor(id/48)%7,Math.floor(id/8)%6,id%8];
  }
  function score(b) {
    valid(Array.isArray(b)&&b.length===4&&fit.shape.every((n,i)=>int(b[i],0,n-1)),'Invalid profile.');
    const z=b.map((v,i)=>fit.z[i][v]), beta=fit.beta;
    let h=beta[0], k=1;
    for(const v of z) h+=v*beta[k++];
    for(const v of z) h+=v*v*beta[k++];
    for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)h+=z[i]*z[j]*beta[k++];
    for(let i=0;i<4;i++){h+=beta[k+b[i]];k+=fit.shape[i];}
    const y=50*Math.exp(h);
    valid(y>0&&Number.isFinite(y),'Model result unavailable.');
    return y;
  }
  function ranks(b) {
    const [r,f,,m]=b;
    return {relay:score(b),recency:-r,frequency:f,peak:m,random:0,
      rfm:Math.round(1e8*(fit.ranks[0][r]+fit.ranks[1][f]+fit.ranks[2][m]))/1e8};
  }
  const methods=['relay','peak','rfm','recency','frequency','random'];
  const quota=(n,p)=>{ valid([10,20,30,50].includes(p),'Unknown budget.');return Math.floor(n*p/100); };
  // Use a fixed test seed for a reproducible tie break and exploration draw.
  const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  function normalize(row) {
    valid(Array.isArray(row)&&row.length===6,'Use six numbers per row.');
    const [months,gifts,years,peak,permission,days]=row;
    valid(int(months,0,240)&&int(gifts,1,300)&&int(years,0,40)&&int(peak,1,5000)
      && int(permission,0,1)&&int(days,0,9999),'Check column limits and permission.');
    const index=(v,cuts)=>cuts.filter(lower=>v>=lower).length;
    // Demo uses a local anchor of RM25 for a historical reference gift of USD50.
    return [index(months,[3,6,9,12,18,24,36]),index(gifts,[2,3,5,9,16,31]),
            index(years,[1,2,4,7,11]),index(2*peak,[21,31,41,61,86,121,201])];
  }
  const header='months,gifts,years,peak_rm,permission,days_since_contact';
  function parse(text) {
    valid(typeof text==='string'&&text.length<140000,'Keep the file below 140 KB.');
    const [h,...rows]=text.trim().split(/\r?\n/);
    valid(h===header && int(rows.length,10,5000),'Use the template and 10 to 5,000 rows.');
    return rows.map((line,i)=>{
      valid(/^\d{1,4}(,\d{1,4}){5}$/.test(line),'Only six unsigned whole numbers per line. Check row '+(i+2)+'.');
      const row=line.split(',').map(Number);normalize(row);return row;
    });
  }
  function sample() {
    const rnd=rng(408);
    const choose=a=>a[Math.floor(rnd()*a.length)];
    return Array.from({length:1060},(_,i)=>{
      const years=choose([0,1,1,2,3,5,6,8,9,12,14,16]);
      const months=Math.min(years*12+8,choose([1,2,3,4,5,6,6,8,8,10,12,14,16,22,30,36,42]));
      const gifts=Math.min(1+years*5,choose([1,1,1,2,2,3,4,5,6,9,12,15,20,32]));
      return [months,gifts,years,choose([5,10,10,15,15,20,20,25,25,25,30,35,50,50,75,100,150]),+(i<1018),i>=1000&&i<1018?7:55+Math.floor(rnd()*290)];
    });
  }
  function plan(rows,pct=20,method='relay') {
    valid(Array.isArray(rows)&&int(rows.length,10,5000)&&methods.includes(method),'Invalid audience or policy.');
    const who=[],states=[],rnd=rng(551);
    let blocked=0,cooling=0;
    for(let i=0;i<rows.length;i++){
      const row=rows[i],b=normalize(row);
      if(!row[4]){blocked++;states.push('No permission');continue;}
      if(row[5]<30){cooling++;states.push('Cooling down');continue;}
      const value=ranks(b)[method];
      who.push({id:i,value,tie:rnd(),draw:rnd()});states.push('Outside quota');
    }
    const n=who.length,k=quota(n,pct);
    const random=method==='random'?k:Math.round(.2*k),priority=k-random;
    who.sort((a,b)=>b.value-a.value||a.tie-b.tie);
    const picks=who.slice(0,priority).concat(who.slice(priority).sort((a,b)=>a.draw-b.draw).slice(0,random));
    const ids=picks.map((x,i)=>{states[x.id]=i<priority?'Priority':'Open draw';return x.id;});
    // Keep ranking scores and row histories out of all outgoing artifacts.
    return {n,blocked,cooling,k,priority,random,states,ids,method,pct};
  }
  function replay(key,pct) {
    valid(['ordinary','match'].includes(key),'Invalid trial arm.');
    const list=globalThis.RELAY_TRIAL[key].map(([id,n,cents,gifts,capped])=>({n,cents,gifts,capped,...ranks(decode(id))}));
    const n=list.reduce((t,x)=>t+x.n,0), k=quota(n,pct),top=k-Math.round(k*.2);
    const pool=list.reduce((t,x)=>t+x.cents,0);
    const result={};
    for(const method of methods){
      list.sort((a,b)=>b[method]-a[method]);
      let left=top,cash=0,giftCount=0,cap=0;
      for(let i=0;i<list.length;){
        let end=i,group=0;
        while(end<list.length&&list[end][method]===list[i][method])group+=list[end++].n;
        const chance=Math.min(group,left)/group;
        left-=Math.min(left,group);
        const w=chance+(1-chance)*(k-top)/(n-top);
        for(;i<end;i++){cash+=w*list[i].cents;giftCount+=w*list[i].gifts;cap+=w*list[i].capped;}
      }
      result[method]={usd1000:cash*10/k,capped1000:cap*10/k,capture:cash/pool,giftRate:giftCount/k};
    }
    return {result,n,k};
  }
  function readRM(x) {
    if(typeof x!=='string'||!/^(0|[1-9]\d{0,3})(\.\d{1,2})?$/.test(x))return null;
    const [a,b='']=x.split('.');return Number(a)*100+Number(b.padEnd(2,'0'));
  }
  const fee=x=>100+Math.floor((3*x+50)/100);
  function ledger(batch,sponsor=10000,clock=Date.now) {
    valid(int(sponsor,0,500000),'Invalid sponsor cap.');
    const active=new Set(batch.ids),blocked=new Set(),used=new Set(),entries=new Map();
    let pending=null,sequence=0,attempts=[];
    function summary() {
      let gross=0,fees=0,matched=0,lost=0,paid=0;
      for(const x of entries.values()) {
        if(x.reversed){lost+=x.fee;continue;}
        gross+=x.gift;fees+=x.fee;matched+=x.match;paid++;
      }
      return {gross,fees,matched,left:sponsor-matched,paid,lost,net:gross+matched-fees,
        reversals:entries.size-paid,available:active.size,withdrawn:blocked.size};
    }
    function quote(slot,gift){
      valid(active.has(slot),'This invitation is unavailable.');
      valid(int(gift,500,50000),'Enter RM5 to RM500 with up to two decimals.');
      const match=Math.min(gift,2500,summary().left),cost=fee(gift);
      return {slot,gift,match,fee:cost,net:gift+match-cost};
    }
    function review(slot,gift){
      const q=quote(slot,gift),now=clock();
      attempts=attempts.filter(t=>now-t<60000);
      valid(attempts.length<10,'Review limit reached. Please wait one minute.');
      attempts.push(now);
      pending=Object.freeze({...q,id:'RR-'+String(++sequence).padStart(3,'0'),expires:now+120000});
      return pending;
    }
    function settle(id,state) {
      valid(['paid','declined'].includes(state),'Unknown transaction state.');
      if(entries.has(id))return {...entries.get(id),repeated:true};
      valid(pending&&pending.id===id,'Check your invitation and review again.');
      const p=pending;pending=null;
      valid(clock()<p.expires,'Review expired. Please review again.');
      if(state==='declined')return {declined:true};
      const q=quote(p.slot,p.gift);
      valid(q.net===p.net&&!used.has(p.slot),'The match changed. Please review again.');
      const done={...q,id,reversed:false};entries.set(id,done);active.delete(p.slot);used.add(p.slot);
      return {...done};
    }
    function reverse(id) {
      valid(entries.has(id),'Unknown receipt.');
      const item=entries.get(id);
      if(item.reversed)return false;
      item.reversed=true;pending=null;return true;
    }
    function withdraw(slot){
      valid(active.has(slot),'Unknown invitation.');
      pending=null;active.delete(slot);blocked.add(slot);
    }
    return {summary,quote,review,settle,reverse,withdraw,cancel:()=>{pending=null;},
            next:()=>active.values().next().value,available:id=>active.has(id),
            list:()=>Array.from(entries.values(),x=>({...x}))};
  }
  function pilot(rows,pct,seed=20261226) {
    valid(int(seed,1,2147483647),'Choose a whole seed from 1 to 2147483647.');
    const eligible=[],rng2=rng(seed);
    valid(Array.isArray(rows)&&int(rows.length,10,5000),'Invalid audience.');
    rows.forEach((r,i)=>{normalize(r);if(r[4]&&r[5]>=30)eligible.push(i);});
    const n=Math.floor(eligible.length/3);
    valid(n>=10,'This exercise requires at least 30 eligible supporters.');
    for(let i=eligible.length-1;i>0;i--){
      const j=Math.floor(rng2()*(i+1));[eligible[i],eligible[j]]=[eligible[j],eligible[i]];
    }
    const arms=['relay','peak','usual'].map((key,j)=>{
      const ids=eligible.slice(j*n,(j+1)*n);
      const invited=key==='usual'?[]:plan(ids.map(i=>rows[i]),pct,key).ids.map(i=>ids[i]);
      return {key,ids,invited};
    });
    return {arms,n,excluded:rows.length-eligible.length,remainder:eligible.length-n*3,seed};
  }
  function pilotTotals(n,records){
    valid(int(n,10,1666)&&Array.isArray(records)&&records.length===3,'Check three arms.');
    const groups=records.map(([donor,match,cost,opt],i)=>{
      valid([donor,match,cost].every(x=>int(x,0,999999))&&int(opt,0,n),'Check amounts and opt-outs.');
      valid(i!==2||match===0,'No trial match in usual care.');
      return {net:donor+match-cost,donor,rate:opt/n};
    });
    return groups.map(x=>({...x,perThousand:Math.round(x.net*1000/n),
      vsRule:Math.round((x.net-groups[1].net)*1000/n),vsUsual:Math.round((x.net-groups[2].net)*1000/n)}));
  }
  return Object.freeze({normalize,decode,score,plan,sample,parse,header,replay,ledger,readRM,fee,pilot,pilotTotals});
})();
