import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../..');
const src=fs.readFileSync(path.join(ROOT,'calculator/analytics.js'),'utf8');
function gcFake(calls){return {count(o){calls.push(o&&o.path&&!o.event?{pageview:true,path:o.path}:(o||{pageview:true}))},get_data(v){return {p:'x',q:w_search()}}};}
let w_search=()=>'';
function load(pathname,search,gc){
  const listeners=[]; const w={location:{pathname,search:search||''},console,setInterval,clearInterval,
    document:{addEventListener:(t,f)=>listeners.push(f)},CustomEvent:class{constructor(t,o){this.detail=o.detail}},dispatchEvent(){}};
  if(gc) w.goatcounter=gc; w_search=()=>w.location.search; w.window=w; vm.createContext(w); vm.runInContext(src,w); return w;
}
test('sends name + page path, no leading slash, no inputs',()=>{
  const calls=[]; const w=load('/adu-models/calculator/san-jose.html','',gcFake(calls));
  w.aduTrack('calc_complete',{city:'san-jose',sqft:600,model:'cottage'});
  assert.equal(calls.length,2); assert.equal(calls[0].pageview,true); assert.equal(calls[0].path,'/adu-models/calculator/san-jose.html'); calls.shift(); assert.equal(calls[0].path,'calc_complete-calculator-san-jose'); assert.equal(calls[0].event,true);
  assert.ok(!calls[0].path.startsWith('/')); assert.equal(JSON.stringify(calls[0]).includes('600'),false); assert.equal(JSON.stringify(calls[0]).includes('cottage'),false);
});
test('hub and model page paths',()=>{
  let calls=[]; let w=load('/adu-models/calculator/','',gcFake(calls)); w.aduTrack('cta_kit_click'); assert.equal(calls.at(-1).path,'cta_kit_click-calculator');
  calls=[]; w=load('/adu-models/models/cottage-600-sq-ft-adu.html','',gcFake(calls)); w.aduTrack('cta_calc_click'); assert.equal(calls.at(-1).path,'cta_calc_click-models-cottage-600-sq-ft-adu');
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
  w.goatcounter.count=o=>calls.push(o&&!o.event?{pageview:true,path:o.path}:o); w.goatcounter.get_data=()=>({q:''}); await new Promise(r=>setTimeout(r,700)); assert.equal(calls.length,2); assert.equal(calls[0].pageview,true); assert.equal(calls[1].path,'calc_start-calculator-fremont');
});
test('built pages load analytics before count.js, with the right endpoint, and no internal UTMs',()=>{
  for(const f of ['calculator/index.html','calculator/oakland.html','models/cottage-600-sq-ft-adu.html']){
    const t=fs.readFileSync(path.join(ROOT,f),'utf8');
    assert.ok(t.includes('data-goatcounter="https://adu-interiordesigns.goatcounter.com/count"'),f);
    assert.ok(t.indexOf('analytics.js')<t.indexOf('gc.zgo.at/count.js'),f);
    assert.ok(!/href="[^"]*utm_/.test(t),f);
  }
});

test('no_onload is set, and the query sent to GoatCounter keeps only campaign params',()=>{
  const w=load('/adu-models/calculator/oakland.html','?city=oakland&model=cottage&sqft=600&finish=basic&utm_source=pinterest&utm_campaign=calc-launch-202701&ref=x',{get_data(){return {p:'p',q:w.location.search}},count(){}});
  assert.equal(w.goatcounter.no_onload,true);
  const gc=w.goatcounter; w.aduTrack('calc_start'); const d=gc.get_data({});
  assert.equal(d.q,'?utm_source=pinterest&utm_campaign=calc-launch-202701&ref=x');
  assert.equal(w.__aduSafeSearch('?model=cottage&sqft=600'),'');
  assert.equal(w.__aduSafeSearch('?Utm_Source=a&city=x'),'?Utm_Source=a');
});

test('referrer is sent without calculator choices',()=>{
  const ref='https://sbui79.github.io/adu-models/calculator/oakland.html?city=oakland&model=cottage&sqft=600#r';
  const w=load('/adu-models/models/cottage-600-sq-ft-adu.html','',{get_data(){return {r:ref,q:''}},count(){}});
  w.aduTrack('amazon_click'); assert.equal(w.goatcounter.get_data({}).r,'https://sbui79.github.io/adu-models/calculator/oakland.html');
});
