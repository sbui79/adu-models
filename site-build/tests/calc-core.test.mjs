// Run: node --test site-build/tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../..');
const core=require(path.join(ROOT,'calculator/calc-core.js'));
const data=JSON.parse(fs.readFileSync(path.join(ROOT,'data/cities.json'),'utf8'));
const city=s=>data.cities.find(c=>c.slug===s);

/* Hand-worked examples (arithmetic written out so a person can check each line).
   all_in cities: cost = sqft x $450 .. sqft x $550.   Rent: HUD FY2026 1-bedroom FMR x 12 (one figure, no range).
   Payback = cost / (annual rent x (1 - allowance)); best uses the low cost, worst the high cost.
   San Jose and Sunnyvale: 2,982 x 12 = 35,784 ; Oakland and Fremont: 2,385 x 12 = 28,620 ; San Francisco: 2,977 x 12 = 35,724.
   San Francisco cost = sqft x $425 x (1 + 10% + 6%) .. sqft x $500 x (1 + 10% + 9%) = x1.16 .. x1.19.
   Row: [sqft, cost low, cost high, working, payback best/worst at 0%, payback best/worst at the 20% default allowance] */
const SJ=[[420,189000,231000,'420x450; 420x550',5.3,6.5,6.6,8.1],   // 189000/35784=5.28 ; 231000/35784=6.46 ; /28627.2 = 6.60 ; 8.07
          [560,252000,308000,'560x450; 560x550',7.0,8.6,8.8,10.8],  // 252000/35784=7.04 ; 308000/35784=8.61 ; 8.80 ; 10.76
          [650,292500,357500,'650x450; 650x550',8.2,10.0,10.2,12.5]]; // 8.17 ; 9.99 ; 10.22 ; 12.49
const OK=[[420,189000,231000,'',6.6,8.1,8.3,10.1],   // 189000/28620=6.60 ; 231000/28620=8.07 ; /22896 = 8.25 ; 10.09
          [560,252000,308000,'',8.8,10.8,11.0,13.5], // 8.81 ; 10.76 ; 11.01 ; 13.45
          [650,292500,357500,'',10.2,12.5,12.8,15.6]]; // 10.22 ; 12.49 ; 12.78 ; 15.61
const H={
  'san-jose':{rent:2982,ex:SJ}, 'sunnyvale':{rent:2982,ex:SJ}, 'oakland':{rent:2385,ex:OK}, 'fremont':{rent:2385,ex:OK},
  'san-francisco':{rent:2977,ex:[
    [420,207060,249900,'420x425=178,500 x1.16=207,060; 420x500=210,000 x1.19=249,900',5.8,7.0,7.2,8.7],   // 207060/35724=5.80 ; 249900/35724=7.00 ; /28579.2 = 7.25 ; 8.74
    [560,276080,333200,'238,000x1.16; 280,000x1.19',7.7,9.3,9.7,11.7],                                    // 7.73 ; 9.33 ; 9.66 ; 11.66
    [650,320450,386750,'276,250x1.16; 325,000x1.19',9.0,10.8,11.2,13.5]]}                                 // 8.97 ; 10.83 ; 11.21 ; 13.53
};
for (const [slug,h] of Object.entries(H)) {
  for (const [sqft,lo,hi,why,pb0,pw0,pb20,pw20] of h.ex) {
    test(`${slug} ${sqft} sq ft matches hand calculation`, () => {
      const r=core.estimate(city(slug),sqft,'any',0);
      assert.equal(r.cost.low,lo,why); assert.equal(r.cost.high,hi,why);
      assert.equal(r.rent.monthlyLow,h.rent); assert.equal(r.rent.monthlyHigh,h.rent);
      assert.equal(r.rent.annualLow,h.rent*12); assert.equal(r.rent.annualHigh,h.rent*12);
      assert.equal(r.payback.yearsBestRounded,pb0); assert.equal(r.payback.yearsWorstRounded,pw0);
      const r2=core.estimate(city(slug),sqft,'any',20);
      assert.equal(r2.cost.low,lo); assert.equal(r2.payback.yearsBestRounded,pb20); assert.equal(r2.payback.yearsWorstRounded,pw20);
    });
  }
}
test('finish thirds split the sourced range (San Jose 600 sq ft)', () => {
  const c=city('san-jose');
  // rate 450..550 split in thirds: 450-483.33, 483.33-516.67, 516.67-550
  let r=core.estimate(c,600,'basic'); assert.deepEqual([r.cost.low,r.cost.high],[270000,290000]);
  r=core.estimate(c,600,'standard'); assert.deepEqual([r.cost.low,r.cost.high],[290000,310000]);
  r=core.estimate(c,600,'higher'); assert.deepEqual([r.cost.low,r.cost.high],[310000,330000]);
});
test('expense allowance reduces rent before payback (San Jose 560, 20%)', () => {
  const r=core.estimate(city('san-jose'),560,'any',20);
  // 252000/(35784x0.8)=8.80 ; 308000/(35784x0.8)=10.76
  assert.equal(r.payback.yearsBestRounded,8.8); assert.equal(r.payback.yearsWorstRounded,10.8);
});
test('unknown cost never becomes a number', () => {
  const r=core.estimate({cost_per_sqft:'unknown',rent:{low:1,high:2}},500,'any');
  assert.equal(r.cost,null);
});
test('bad input is rejected', () => {
  assert.throws(()=>core.estimate(city('oakland'),50,'any'));
  assert.throws(()=>core.estimate(city('oakland'),500,'gold'));
});
test('range always has low <= high and rent range is conservative-labelled', () => {
  for (const c of data.cities) for (const s of [420,480,540,560,600,620,650]) for (const f of ['any','basic','standard','higher']) {
    const r=core.estimate(c,s,f); assert.ok(r.cost.low<=r.cost.high);
  }
  for (const c of data.cities) assert.match(c.rent.conservative_note,/conservative/);
});
test('display helpers', () => {
  assert.equal(core.usd(231000),'$231,000'); assert.equal(core.roundK(249900),250000); assert.equal(core.roundK(207060),207000);
});
test('prototype keys are not valid finish levels', () => {
  for (const k of ['constructor','__proto__','toString','hasOwnProperty']) assert.throws(()=>core.estimate(city('oakland'),500,k));
});
test('sqft bounds: 150 and 1200 accepted, 149 and 1201 rejected, NaN rejected', () => {
  assert.equal(core.MIN_SQFT,150); assert.equal(core.MAX_SQFT,1200);
  assert.ok(core.estimate(city('oakland'),150,'any').cost); assert.ok(core.estimate(city('oakland'),1200,'any').cost);
  assert.throws(()=>core.estimate(city('oakland'),149,'any')); assert.throws(()=>core.estimate(city('oakland'),1201,'any')); assert.throws(()=>core.estimate(city('oakland'),NaN,'any'));
});
test('expense allowance is clamped to 0..60 (never Infinity or NaN)', () => {
  for (const e of [100,-5,'abc',Infinity]) { const r=core.estimate(city('oakland'),600,'any',e); assert.ok(isFinite(r.payback.yearsBest)&&isFinite(r.payback.yearsWorst),String(e)); }
  assert.equal(core.estimate(city('oakland'),600,'any',100).expensePct,60);
});
