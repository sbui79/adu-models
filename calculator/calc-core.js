/* ADU planning estimate math. Pure functions, no DOM, no network. Runs in the browser and in Node tests.
   All inputs come from data/cities.json (built from data/cities.yaml). Anything marked "unknown" is never turned into a number. */
(function (root) {
  'use strict';
  var MIN_SQFT = 150, MAX_SQFT = 1200;
  var FINISH = { any: [0, 1], basic: [0, 1 / 3], standard: [1 / 3, 2 / 3], higher: [2 / 3, 1] };

  function isNum(v) { return typeof v === 'number' && isFinite(v); }

  /* city: one entry of cities.json. sqft: number. finish: any|basic|standard|higher. expensePct: 0-60 (user assumption). */
  function estimate(city, sqft, finish, expensePct) {
    finish = finish || 'any';
    expensePct = Number(expensePct) || 0;
    if (expensePct < 0) expensePct = 0;
    if (expensePct > 60) expensePct = 60;
    var span = Object.prototype.hasOwnProperty.call(FINISH, finish) ? FINISH[finish] : null;
    if (!span) throw new Error('unknown finish: ' + finish);
    if (!isNum(sqft) || sqft < MIN_SQFT || sqft > MAX_SQFT) throw new Error('sqft must be between ' + MIN_SQFT + ' and ' + MAX_SQFT);
    var cp = city.cost_per_sqft;
    if (!cp || !isNum(cp.low)) return { cost: null, reason: 'cost per square foot is unknown for this city' };
    var rateLow = cp.low + (cp.high - cp.low) * span[0];
    var rateHigh = cp.low + (cp.high - cp.low) * span[1];
    var multLow = 1, multHigh = 1;
    if (cp.basis === 'construction') {
      multLow = 1 + city.design_pct.low + city.city_fees_pct.low;
      multHigh = 1 + city.design_pct.high + city.city_fees_pct.high;
    }
    var cost = { low: Math.round(sqft * rateLow * multLow), high: Math.round(sqft * rateHigh * multHigh) };
    var r = city.rent, out = { cost: cost, finish: finish, sqft: sqft };
    if (r && isNum(r.low) && isNum(r.high)) {
      var net = 1 - expensePct / 100;
      var annLow = r.low * 12, annHigh = r.high * 12;
      out.rent = { monthlyLow: r.low, monthlyHigh: r.high, annualLow: annLow, annualHigh: annHigh };
      out.expensePct = expensePct;
      // best case: cheapest build with the higher rent; worst case: dearest build with the lower rent
      out.payback = {
        yearsBest: cost.low / (annHigh * net),
        yearsWorst: cost.high / (annLow * net)
      };
      out.payback.yearsBestRounded = Math.round(out.payback.yearsBest * 10) / 10;
      out.payback.yearsWorstRounded = Math.round(out.payback.yearsWorst * 10) / 10;
    }
    return out;
  }

  /* Display helpers: money is shown rounded to the nearest $1,000 so it does not look more exact than it is. */
  function roundK(v) { return Math.round(v / 1000) * 1000; }
  function usd(v) { return '$' + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  var api = { MIN_SQFT: MIN_SQFT, MAX_SQFT: MAX_SQFT, estimate: estimate, roundK: roundK, usd: usd, FINISH: FINISH };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AduCalc = api;
})(typeof window !== 'undefined' ? window : this);
