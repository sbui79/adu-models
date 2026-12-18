import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../..');
const src=fs.readFileSync(path.join(ROOT,'calculator/analytics.js'),'utf8');
function load(pathname,search,gc){
  const listeners=[]; const w={location:{pathname,search:search||''},console,setInterval,clearInterval,
    document:{addEventListener:(t,f)=>listeners.push(f)},CustomEvent:class{constructor(t,o){this.detail=o.detail}},dispatchEvent(){}};
  if(gc) w.goatcounter=gc; w.window=w; vm.createContext(w); vm.runInContext(src,w); return w;
}
test('sends name + page path, no leading slash, no inputs',()=>{
  const calls=[]; const w=load('/adu-models/calculator/san-jose.html','',{count:o=>calls.push(o)});
  w.aduTrack('calc_complete',{city:'san-jose',sqft:600,model:'cottage'});
  assert.equal(calls.length,1); assert.equal(calls[0].path,'calc_complete-calculator-san-jose'); assert.equal(calls[0].event,true);
  assert.ok(!calls[0].path.startsWith('/')); assert.equal(JSON.stringify(calls[0]).includes('600'),false); assert.equal(JSON.stringify(calls[0]).includes('cottage'),false);
});
test('hub and model page paths',()=>{
  let calls=[]; let w=load('/adu-models/calculator/','',{count:o=>calls.push(o)}); w.aduTrack('cta_kit_click'); assert.equal(calls[0].path,'cta_kit_click-calculator');
  calls=[]; w=load('/adu-models/models/cottage-600-sq-ft-adu.html','',{count:o=>calls.push(o)}); w.aduTrack('cta_calc_click'); assert.equal(calls[0].path,'cta_calc_click-models-cottage-600-sq-ft-adu');
});
test('works when GoatCounter is blocked (no throw, events kept in memory)',()=>{
  const w=load('/adu-models/calculator/oakland.html','',null); w.aduTrack('calc_start',{city:'oakland'}); assert.equal(w.__aduEvents.length,1);
  w.goatcounter={}; w.aduTrack('calc_print'); assert.equal(w.__aduEvents.length,2);
});
test('allow_local only with ?gclocal=1',()=>{
  assert.equal(load('/x','?gclocal=1').goatcounter.allow_local,true);
  assert.equal(load('/x','').goatcounter.allow_local,undefined);
});
test('events queued until GoatCounter loads',async()=>{
  const calls=[]; const w=load('/adu-models/calculator/fremont.html',''); w.aduTrack('calc_start'); assert.equal(calls.length,0);
  w.goatcounter.count=o=>calls.push(o); await new Promise(r=>setTimeout(r,700)); assert.equal(calls.length,1); assert.equal(calls[0].path,'calc_start-calculator-fremont');
});
test('built pages load analytics before count.js, with the right endpoint, and no internal UTMs',()=>{
  for(const f of ['calculator/index.html','calculator/oakland.html','models/cottage-600-sq-ft-adu.html']){
    const t=fs.readFileSync(path.join(ROOT,f),'utf8');
    assert.ok(t.includes('data-goatcounter="https://adu-interiordesigns.goatcounter.com/count"'),f);
    assert.ok(t.indexOf('analytics.js')<t.indexOf('gc.zgo.at/count.js'),f);
    assert.ok(!/href="[^"]*utm_/.test(t),f);
  }
});
