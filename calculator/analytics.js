/* Event hooks for the ADU calculator and model pages. Sends events to GoatCounter (no cookies) when its script is loaded.
   If GoatCounter is blocked or not loaded, everything still works and events are only kept in memory (window.__aduEvents).
   Events: calc_start, calc_complete, calc_print, cta_kit_click, cta_model_click, cta_builder_click, cta_calc_click (model page button).
   Sent to GoatCounter: the event name plus the page path only, e.g. "calc_complete-calculator-san-jose". Event paths never start with "/".
   Never sent: square feet, city/model choices, or any typed text. Those stay in memory (props) for tests only.
   Local testing: GoatCounter ignores localhost. Open any page with ?gclocal=1 to allow it (this file sets allow_local before count.js loads).
   Add ?adudebug=1 to see events in the console. Load this file BEFORE the GoatCounter count.js tag. */
(function (w) {
  'use strict';
  var seen = w.__aduEvents = w.__aduEvents || [];
  var pending = [];
  var debug = /[?&]adudebug=1/.test(w.location.search);
  w.goatcounter = w.goatcounter || {};
  if (/[?&]gclocal=1/.test(w.location.search)) w.goatcounter.allow_local = true;

  function pagePart() {
    // "/adu-models/calculator/san-jose.html" -> "calculator-san-jose" ; hub -> "calculator"
    var p = w.location.pathname.replace(/^\/adu-models\//, '').replace(/^\/+/, '').replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/+$/, '');
    p = p.replace(/[^a-zA-Z0-9_\/-]/g, '').replace(/\//g, '-');
    return p || 'home';
  }
  function send(name) {
    var gc = w.goatcounter;
    if (!gc || typeof gc.count !== 'function') return false;
    try { gc.count({ path: name + '-' + pagePart(), title: name, event: true }); return true; } catch (e) { return true; }
  }
  function flush() { var left = []; pending.forEach(function (n) { if (!send(n)) left.push(n); }); pending = left; return !left.length; }
  function schedule() {
    var tries = 0, t = w.setInterval(function () { tries++; if (flush() || tries > 12) w.clearInterval(t); }, 500);
  }

  w.aduTrack = function (name, props) {
    var ev = { name: name, props: props || {}, t: Date.now() };
    try {
      seen.push(ev);
      if (debug && w.console) w.console.log('[adu event]', name, ev.props);
      if (w.CustomEvent && w.dispatchEvent) w.dispatchEvent(new w.CustomEvent('adu:event', { detail: ev }));
      if (!send(name)) { pending.push(name); if (pending.length === 1) schedule(); }
    } catch (e) { /* analytics must never break the page */ }
  };

  // Plain buttons/links on other pages: <a data-adu-event="cta_calc_click">
  w.document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest && e.target.closest('[data-adu-event]');
    if (el) w.aduTrack(el.getAttribute('data-adu-event'), {});
  }, true);
})(window);
