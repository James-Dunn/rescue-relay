'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),root=path.join(__dirname,'..');
const clock=process.hrtime.bigint;
const start=clock();
require('../app/model.js');require('../app/core.js');
const init=Number(clock()-start)/1e6;
const R=globalThis.Relay;
const all=Array.from({length:2688},(_,i)=>R.decode(i));
const rows=R.sample();let total=0;
function bench(n,warmup,fn){
  const t=[];
  for(let i=0;i<n+warmup;i++){
    const s=clock();total+=fn(i);
    const v=Number(clock()-s)/1e6;
    if(i>=warmup)t.push(v);
  }
  t.sort((a,b)=>a-b);
  return {n,warmup,p50:t[n/2-1],p95:t[n*.95-1],max:t.at(-1)};
}
const scoring=bench(60000,10000,i=>R.score(all[i%2688]));
const selection=bench(1000,100,i=>R.plan(rows,[10,20,30,50][i%4]).ids.at(-1));
const files=fs.readdirSync(path.join(root,'app'),{recursive:true}).filter(p=>/\.(woff2|html|webp|svg|js|css)$/.test(p));
const sizes=Object.fromEntries(files.map(p=>[p,fs.statSync(path.join(root,'app',p)).size]));
const report={metric:'individual calls in ms, excluding DOM',node:process.version,arch:process.arch,os:os.type(),
  cpu:os.cpus()[0]?.model,init_ms:init,scoring,selection,checksum:total,assets_bytes:sizes,
  uncached_bytes:Object.values(sizes).reduce((a,b)=>a+b,0)};
fs.writeFileSync(path.join(root,'results','latency.json'),JSON.stringify(report,null,2)+'\n');
console.log(report);
