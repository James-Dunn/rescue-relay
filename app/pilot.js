'use strict';
// A separate rehearsal. Never contacts anybody or changes the matched campaign.
globalThis.PilotView=(()=>{
  const R=globalThis.Relay;
  const el=s=>document.getElementById(s);
  const names=['Relay','Prior peak','Usual care'];
  const amount=x=>(x<0?'−':'')+'RM'+(Math.abs(x)/100).toFixed(2);
  let test,seed=20261226;
  function show(rows,pct){
    if(rows.filter(r=>r[4]&&r[5]>=30).length<30)return '<h1>Too few eligible examples</h1><p>Use at least 30 eligible rows in this rehearsal.</p><a class="link" href="#plan">Back to campaign</a>';
    test=R.pilot(rows,pct,seed);
    const n=test.n,k=test.arms[0].invited.length;
    return `<div class="intro"><div class="eyebrow">Local rehearsal · Fictional figures</div><h1>Would they have <em>given anyway?</em></h1>
    <p>Compare three randomly assigned groups over 30 days. Keep every supporter in the results, including those who never got a special invitation.</p></div>
    <div class="cols pilot"><section class="panel"><h2>Design a fair test</h2>
    <p>${n} people per group. Use the same page, timing and sponsor terms for both invitation methods. Usual care keeps the regular donation link.</p>
    <table><thead><tr><th>Group</th><th>Eligible</th><th>Extra invites</th></tr></thead><tbody>${test.arms.map((a,i)=>`<tr><td>${names[i]}</td><td>${n}</td><td>${a.invited.length}</td></tr>`).join('')}</tbody></table>
    <p class="hint">${test.excluded} excluded for permission or cooldown. ${test.remainder} held aside for equal groups. Assignments are separate from the demo ledger.</p>
    <div class="actions"><button class="primary" type="button" data-act="pilotExport">Export test plan</button><button class="secondary" data-act="shuffle" type="button">Redraw & reset</button></div>
    <p class="hint">Sample seed ${seed}. Fix the allocation before any real pilot. Budget at most ${k} invitations per active arm. Give each arm an independent sponsor allowance.</p>
    </section>
    <section class="panel"><h2>Test the arithmetic</h2><p>Illustrative totals in RM. Replace with fictional examples only. Include all channels, subtract refunds and enter fees and staff time as costs.</p>
    <div class="matrix"><span></span>${names.map(n=>`<b>${n}</b>`).join('')}
      ${['Gifts','Sponsor','Costs','Opt-outs'].map((key,i)=>`<b>${key}</b>`+names.map((name,j)=>`<input inputmode="decimal" autocomplete="off" class="metric" id="x${i}${j}" aria-label="${name} ${key}" value="${[[65,60,55],[25,25,0],[27,20,0],[1,0,0]][i][j]}" ${i===1&&j===2?'readonly':''}>`).join('')).join('')}
    </div>
    <div id="pilotResult" aria-live="polite"></div>
    <p class="hint">Descriptive examples only. No real trial has occurred. Small groups give unstable estimates.</p></section></div>
    <details><summary>How to decide whether to proceed</summary><p>Before a real pilot, agree on a sample size and fixed horizon with the partner. Deduplicate supporters and randomize once. Record settled donations across all channels, extra sponsor cash, fees, losses, staff time and opt-outs per assigned person. Keep the regular link open to every group. Review uncertainty and a harm threshold before scaling. A universal public match is another useful control if approved and affordable.</p></details>`;
  }
  function recalc(){
    if(!el('pilotResult'))return;
    try{
      const vals=names.map((name,j)=>[0,1,2,3].map(i=>{
        const s=el('x'+i+j).value;
        return i===3?(/^\d+$/.test(s)?Number(s):null):R.readRM(s);
      }));
      const g=R.pilotTotals(test.n,vals);
      const row=(k,v)=>`<div class="row"><span>${k}</span><strong>${v}</strong></div>`;
      el('pilotResult').innerHTML=row('Relay net vs prior peak',amount(g[0].net-g[1].net))+row('Relay net vs usual care',amount(g[0].net-g[2].net))
        +`<b class="${g[0].rate>Math.min(g[1].rate,g[2].rate)?'warn':'positive'}">${g[0].rate>Math.min(g[1].rate,g[2].rate)?'Review higher opt-outs before scaling.':'Check uncertainty before scaling.'}</b>`;
    }catch(e){el('pilotResult').textContent='Use valid amounts under RM10,000 and whole opt-out counts within the group.';}
  }
  function csv(){
    const lines=['trial_seed,row,group,extra_invitation'];
    for(const a of test.arms){const selected=new Set(a.invited);for(const i of a.ids)
      lines.push([seed,'R'+String(i+1).padStart(4,'0'),a.key,Number(selected.has(i))].join(','));}
    return lines.join('\r\n');
  }
  return {show,csv,recalc,shuffle:()=>{seed=1+(Math.imul(1664525,seed)+1013904223>>>0)%2147483646;}};
})();
