/* ADU cost calculator UI. Needs calc-core.js and analytics.js. All math runs in the browser. This file makes no network calls; analytics.js talks to GoatCounter (counts only, no inputs). */
(function () {
  'use strict';
  var D = JSON.parse(document.getElementById('adu-data').textContent);
  var core = window.AduCalc, track = window.aduTrack || function () {};
  var $ = function (id) { return document.getElementById(id); };
  var cityBy = Object.create(null), modelBy = Object.create(null); // no prototype keys like 'constructor'
  D.cities.forEach(function (c) { cityBy[c.slug] = c; });
  D.models.forEach(function (m) { modelBy[m.key] = m; });
  var q = new URLSearchParams(location.search);
  var st = { city: D.defaultCity || null, model: null, custom: null, finish: 'any', expense: 0 };
  var started = false, completed = false;

  function el(tag, text, cls) { var n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
  function link(text, href) { var a = el('a', text); a.href = href; a.rel = 'noopener noreferrer'; a.target = '_blank'; return a; }
  // strict whole-number parse for square feet: digits only, inside the allowed range, else null
  function parseSqft(v) { v = String(v == null ? '' : v).trim(); if (!/^\d{1,4}$/.test(v)) return null; var n = parseInt(v, 10); return (n >= core.MIN_SQFT && n <= core.MAX_SQFT) ? n : null; }
  function money(v) { return core.usd(core.roundK(v)); }
  function props() {
    var s = sqft();
    return { city: st.city, model: st.model, sqft: s, finish: st.finish };
  }
  function sqft() {
    if (st.model === 'custom') return st.custom;
    return modelBy[st.model] ? modelBy[st.model].sqft : null;
  }
  function start() { if (!started) { started = true; track('calc_start', props()); } }

  function pressed(group, value) {
    if (!group) return;
    group.querySelectorAll('[role=radio]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.v === value)); b.tabIndex = (b.dataset.v === value || (!value && b === group.querySelector('[role=radio]'))) ? 0 : -1; });
  }
  function wireRadios(id, onPick) {
    var g = $(id); if (!g) return;
    g.addEventListener('click', function (e) { var b = e.target.closest('[role=radio]'); if (b) { onPick(b.dataset.v); } });
    g.addEventListener('keydown', function (e) {
      var k = e.key; if (k !== 'ArrowRight' && k !== 'ArrowLeft' && k !== 'ArrowDown' && k !== 'ArrowUp') return;
      var all = Array.prototype.slice.call(g.querySelectorAll('[role=radio]')), i = all.indexOf(document.activeElement);
      if (i < 0) return; e.preventDefault();
      var n = all[(i + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : all.length - 1)) % all.length]; n.focus(); onPick(n.dataset.v);
    });
  }

  function syncUrl() {
    // keep every other parameter (utm_*, ref) so GoatCounter and other tools still see the campaign
    var p = new URLSearchParams(location.search);
    ['city', 'model', 'sqft', 'finish'].forEach(function (k) { p.delete(k); });
    if (!D.defaultCity && st.city) p.set('city', st.city);
    if (st.model) p.set('model', st.model);
    if (st.model === 'custom' && st.custom) p.set('sqft', st.custom);
    if (st.finish !== 'any') p.set('finish', st.finish);
    var s = p.toString();
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '')); } catch (e) { /* ignore */ }
  }

  function render() {
    var out = $('result'); out.textContent = ''; $('live').textContent = '';
    var c = cityBy[st.city], s = sqft();
    if (!c || !s) {
      out.appendChild(el('p', !c ? 'Step 1: pick a city to see its numbers.' : 'Step 2: pick a model (or enter your own size) to see the numbers.', 'empty'));
      $('ctas').hidden = true; return;
    }
    var r = core.estimate(c, s, st.finish, st.expense);
    var name = st.model === 'custom' ? 'Custom ' + s + ' sq ft ADU' : modelBy[st.model].name + ', ' + s + ' sq ft';
    out.appendChild(el('p', 'ADU planning estimate', 'printtitle printonly'));
    out.appendChild(el('p', name + ' in ' + c.city + (st.finish !== 'any' ? ' · finish level: ' + st.finish : '') + ' · data checked ' + D.dataAsOf, 'who'));
    var cards = el('div', null, 'cards');
    function card(lab, big, sub) { var d = el('div', null, 'card'); d.appendChild(el('p', lab, 'lab')); d.appendChild(el('b', big, 'big')); d.appendChild(el('span', sub, 'sub')); cards.appendChild(d); }
    if (r.cost) {
      var cp = c.cost_per_sqft;
      card('Build cost, planning range', money(r.cost.low) + ' to ' + money(r.cost.high),
        (cp.basis === 'all_in' ? 'Includes design, permits and construction (source figure $' + cp.low + ' to $' + cp.high + ' per sq ft). ' : 'Construction $' + cp.low + ' to $' + cp.high + ' per sq ft, plus design and city fees from the SF figures below. ') +
        (cp.scope === 'regional_reference' ? 'Not specific to ' + c.city + '.' : 'County-level figure.'));
    }
    if (r.rent) {
      card('Rent, conservative', core.usd(r.rent.monthlyLow) + ' to ' + core.usd(r.rent.monthlyHigh) + ' a month',
        core.usd(r.rent.annualLow) + ' to ' + core.usd(r.rent.annualHigh) + ' a year. HUD Fair Market Rent (studio to 1 bedroom), about the 40th percentile of rents.');
      card('Simple payback', r.payback.yearsBestRounded + ' to ' + r.payback.yearsWorstRounded + ' years',
        'Build cost divided by yearly rent' + (st.expense ? ', after a ' + st.expense + '% allowance for vacancy and costs (your assumption).' : ', before vacancy, taxes, insurance and upkeep.'));
    }
    out.appendChild(cards);
    $('live').textContent = r.cost ? ('Estimate for ' + name + ' in ' + c.city + ': build cost ' + money(r.cost.low) + ' to ' + money(r.cost.high) + (r.rent ? ', rent ' + core.usd(r.rent.monthlyLow) + ' to ' + core.usd(r.rent.monthlyHigh) + ' a month, payback ' + r.payback.yearsBestRounded + ' to ' + r.payback.yearsWorstRounded + ' years.' : '.')) : '';
    out.appendChild(el('p', 'Planning estimate, not a quote. Building an ADU needs permit drawings from a licensed professional. Check with your city before you plan. Ranges, not promises.', 'disclaimer'));

    out.appendChild(el('h3', 'Where these numbers come from'));
    var ul = el('ul', null, 'src');
    var li = el('li'); li.appendChild(document.createTextNode('Cost per sq ft: '));
    li.appendChild(link(c.cost_per_sqft.source_name, c.cost_per_sqft.source_url)); li.appendChild(document.createTextNode(', checked ' + c.cost_per_sqft.checked_on + '. ' + (c.cost_per_sqft.note || ''))); ul.appendChild(li);
    ['design_pct', 'city_fees_pct'].forEach(function (k) {
      var p = c[k]; if (p && p.source_url) { var l = el('li'); l.appendChild(document.createTextNode((k === 'design_pct' ? 'Design and engineering ' : 'City fees ') + Math.round(p.low * 100) + (p.low !== p.high ? '% to ' + Math.round(p.high * 100) : '') + '% of construction: ')); l.appendChild(link(p.source_name, p.source_url)); l.appendChild(document.createTextNode(', checked ' + p.checked_on + '.')); ul.appendChild(l); }
    });
    li = el('li'); li.appendChild(document.createTextNode('Rent: ')); li.appendChild(link('HUD FY2026 Fair Market Rents, ' + c.rent.area, c.rent.source_url));
    li.appendChild(document.createTextNode(', studio $' + c.rent.low.toLocaleString('en-US') + ' and 1 bedroom $' + c.rent.high.toLocaleString('en-US') + ' a month, checked ' + c.rent.checked_on + '. ' + c.rent.conservative_note)); ul.appendChild(li);
    c.fees.forEach(function (f) {
      var l = el('li'); var unk = /^unknown/i.test(f.amount_or_rule);
      l.appendChild(document.createTextNode(f.name + ': ' + (unk ? 'unknown, not included in the numbers above. ' + (/^unknown \(/i.test(f.amount_or_rule) ? f.amount_or_rule.replace(/^unknown /i, '') + ' ' : '') : f.amount_or_rule + ' ')));
      if (/^https?:/.test(f.source_url || '')) { l.appendChild(link('source', f.source_url)); l.appendChild(document.createTextNode(', checked ' + f.checked_on + '.')); } else { l.appendChild(document.createTextNode('No source found, checked ' + f.checked_on + '.')); }
      ul.appendChild(l);
    });
    if (s >= 750) { var big = el('li', 'Size warning: this size is 750 sq ft or more. The state rule that bars impact fees applies only below 750 sq ft, so impact fees may apply and are NOT included in these numbers. Ask your city.'); big.className = 'disclaimer'; ul.appendChild(big); }
    out.appendChild(ul);
    var pr = el('p', 'Printed or saved ' + new Date().toISOString().slice(0, 10) + ' from ' + location.href.split('#')[0] + '. AI-generated concept images and plans on this site are for design inspiration, not for construction.', 'printonly small');
    out.appendChild(pr);

    // CTAs
    $('ctas').hidden = false;
    var mb = $('cta-model'), cl = $('cta-checklist');
    if (st.model !== 'custom') { var m = modelBy[st.model]; mb.href = '../' + m.url; mb.textContent = 'See the ' + m.name + ' plan and furnishing list'; mb.hidden = false; cl.href = '../downloads/' + m.checklist; cl.hidden = false; }
    else { mb.hidden = true; cl.hidden = true; }
    syncUrl();
    if (!completed) { completed = true; track('calc_complete', props()); }
  }

  var scrolled = false;
  function scrollToResult() {
    if (scrolled || !$('ctas') || $('ctas').hidden) return;
    var box = $('resultwrap'); if (!box) return;
    if (box.getBoundingClientRect().top < window.innerHeight * 0.6) { scrolled = true; return; } // already in view
    scrolled = true;
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }
  function setCity(v) { start(); st.city = v; pressed($('city-group'), v); render(); scrollToResult(); }
  function setFinish(v) { start(); st.finish = v; pressed($('finish-group'), v); render(); scrollToResult(); }
  function setModel(v, fromUser) {
    if (fromUser) start();
    st.model = v || null; $('customwrap').hidden = v !== 'custom';
    if (v === 'custom') { st.custom = parseSqft($('custom').value); }
    render(); if (fromUser) scrollToResult();
  }

  // build model select
  var sel = $('model');
  D.models.forEach(function (m) { var o = el('option', m.name + ', ' + m.sqft + ' sq ft'); o.value = m.key; sel.appendChild(o); });
  var oc = el('option', 'Custom size (enter square feet)'); oc.value = 'custom'; sel.appendChild(oc);
  sel.addEventListener('change', function () { setModel(sel.value, true); });
  $('custom').addEventListener('input', function () { start(); st.custom = parseSqft(this.value); $('customerr').hidden = !!st.custom || !this.value; render(); });
  $('expense').addEventListener('change', function () { start(); st.expense = Math.min(60, Math.max(0, parseInt(this.value, 10) || 0)); render(); });
  wireRadios('city-group', setCity);
  wireRadios('finish-group', setFinish);

  $('btn-print').addEventListener('click', function () { track('calc_print', props()); window.print(); });
  $('cta-model').addEventListener('click', function () { track('cta_model_click', props()); });
  $('btn-kit').addEventListener('click', function () { track('cta_kit_click', props()); $('kit-thanks').hidden = false; });
  $('btn-builder').addEventListener('click', function () { track('cta_builder_click', props()); $('builder-thanks').hidden = false; });

  // initial state from the page and the URL (?city=&model=&sqft=&finish=)
  var qc = q.get('city'); if (!D.defaultCity && qc && cityBy[qc]) st.city = qc;
  var qm = q.get('model'); var qf = q.get('finish');
  if (qf && Object.prototype.hasOwnProperty.call(core.FINISH, qf)) st.finish = qf;
  if (qm === 'custom') { var qs = parseSqft(q.get('sqft')); if (qs) { st.model = 'custom'; st.custom = qs; $('custom').value = qs; $('customwrap').hidden = false; sel.value = 'custom'; } }
  else if (qm && modelBy[qm]) { st.model = qm; sel.value = qm; }
  if (st.city) pressed($('city-group'), st.city); else pressed($('city-group'), null);
  pressed($('finish-group'), st.finish);
  if (st.city && st.model) { started = true; track('calc_start', Object.assign(props(), { source: 'link' })); }
  try { render(); } catch (e) { $('result').textContent = 'Something went wrong with this link. Pick a city and a model above.'; }
})();
